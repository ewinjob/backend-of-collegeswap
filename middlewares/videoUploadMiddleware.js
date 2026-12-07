const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadsRoot = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, '..', 'uploads');
const uploadDirectory = path.join(uploadsRoot, 'videos');
fs.mkdirSync(uploadDirectory, { recursive: true });

const extensionsByMime = {
  'video/mp4': ['.mp4', '.m4v'],
  'video/webm': ['.webm'],
  'video/quicktime': ['.mov'],
  'video/ogg': ['.ogv', '.ogg'],
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDirectory),
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      callback(null, `${crypto.randomUUID()}${extension}`);
    },
  }),
  limits: { fileSize: 100 * 1024 * 1024, files: 1, fields: 12, fieldSize: 64 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = extensionsByMime[file.mimetype];
    if (!allowedExtensions || !allowedExtensions.includes(extension)) {
      const error = new Error('Choose an MP4, WebM, MOV, or OGG video file.');
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
}).single('video');

async function hasValidVideoSignature(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  const handle = await fs.promises.open(file.path, 'r');
  try {
    const header = Buffer.alloc(16);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (['.mp4', '.m4v', '.mov'].includes(extension)) return bytesRead >= 8 && header.toString('ascii', 4, 8) === 'ftyp';
    if (['.webm'].includes(extension)) return header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    if (['.ogv', '.ogg'].includes(extension)) return header.toString('ascii', 0, 4) === 'OggS';
    return false;
  } finally {
    await handle.close();
  }
}

module.exports = (req, res, next) => {
  upload(req, res, (error) => {
    if (!error) {
      if (!req.file) return next();
      return hasValidVideoSignature(req.file).then((valid) => {
        if (valid) return next();
        return fs.promises.unlink(req.file.path).catch(() => {}).finally(() => {
          res.status(400).json({ error: 'This file does not look like a valid video. Try exporting it as MP4, WebM, MOV, or OGG.' });
        });
      }).catch((signatureError) => {
        console.error('[videoUploadMiddleware]', signatureError.message);
        return fs.promises.unlink(req.file.path).catch(() => {}).finally(() => {
          res.status(400).json({ error: 'Could not verify this video file. Please try another export.' });
        });
      });
    }
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Video is too large. Maximum upload size is 100 MB.' });
    }
    if (error instanceof multer.MulterError) return res.status(400).json({ error: 'The video upload could not be read. Please choose one video and try again.' });
    return res.status(error.status || 400).json({ error: error.message || 'Invalid video file.' });
  });
};
