const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadsRoot = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(__dirname, '..', 'uploads');
const imageDirectory = path.join(uploadsRoot, 'images');
fs.mkdirSync(imageDirectory, { recursive: true });

const imageTypes = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, imageDirectory),
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 4 * 1024 * 1024, files: 3, fields: 30, fieldSize: 64 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!imageTypes[file.mimetype]?.includes(extension)) {
      const error = new Error('Choose a JPG, PNG, or WebP image.');
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
}).array('images', 3);

async function validImageSignature(file) {
  const handle = await fs.promises.open(file.path, 'r');
  try {
    const header = Buffer.alloc(12);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (file.mimetype === 'image/jpeg') return bytesRead >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    if (file.mimetype === 'image/png') return header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (file.mimetype === 'image/webp') return header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP';
    return false;
  } finally {
    await handle.close();
  }
}

module.exports = (req, res, next) => {
  upload(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Each photo must be 4 MB or smaller.' });
      if (error instanceof multer.MulterError) return res.status(400).json({ error: 'Choose up to three JPG, PNG, or WebP photos.' });
      return res.status(error.status || 400).json({ error: error.message || 'Invalid image file.' });
    }
    Promise.all((req.files || []).map(validImageSignature)).then((results) => {
      if (results.every(Boolean)) return next();
      return Promise.all((req.files || []).map((file) => fs.promises.unlink(file.path).catch(() => {})))
        .then(() => res.status(400).json({ error: 'One of these files is not a valid JPG, PNG, or WebP image.' }));
    }).catch((signatureError) => {
      console.error('[imageUploadMiddleware]', signatureError.message);
      return Promise.all((req.files || []).map((file) => fs.promises.unlink(file.path).catch(() => {})))
        .then(() => res.status(400).json({ error: 'Could not verify the selected photo.' }));
    });
  });
};
