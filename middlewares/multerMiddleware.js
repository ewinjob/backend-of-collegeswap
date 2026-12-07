const multer = require("multer");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === "images") {
      cb(null, "./uploads/images/");
    } else {
      cb(null, "./uploads/videos/");
    }
  },
  filename: (req, file, cb) => {
    if (file.fieldname === "images") {
      cb(null, file.originalname + ".jpg");
    } else {
      cb(null, file.originalname + ".mp4");
    }
  },
});

const multerMiddleware = multer({
  storage
});

module.exports = multerMiddleware;
