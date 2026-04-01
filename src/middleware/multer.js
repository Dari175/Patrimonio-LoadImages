// src/middleware/multer.js
const multer = require('multer');

const ALLOWED_MIMETYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/tiff'];
const MAX_FILE_SIZE_MB  = 200; // 200 MB por archivo

const storage = multer.memoryStorage(); // Buffer en RAM; Cloudinary lo recibe directo

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIMETYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Tipo de archivo no permitido: ${file.mimetype}. Solo imágenes.`), false);
  }
};

// Para subida de UN solo archivo (campo "image")
const uploadSingle = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
}).single('image');

// Para subida de MÚLTIPLES archivos (campo "images", hasta 200)
const uploadMultiple = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024, files: 200 },
}).array('images', 200);

// Wrapper que convierte el callback de multer en promesa
function wrapMulter(handler) {
  return (req, res, next) => {
    handler(req, res, (err) => {
      if (err) return next(err);
      next();
    });
  };
}

module.exports = {
  uploadSingle:   wrapMulter(uploadSingle),
  uploadMultiple: wrapMulter(uploadMultiple),
};
