import multer from 'multer';
import { config } from '../config/index.js';
import { HttpError } from './httpError.js';

const { maxFileSizeBytes, maxFiles, allowedMimeTypes } = config.upload;

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxFileSizeBytes, files: maxFiles },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) return cb(null, true);
    cb(
      new HttpError(
        415,
        `"${file.originalname}" is not a supported image. Use JPG, PNG or WEBP.`,
        'UNSUPPORTED_FILE_TYPE',
      ),
    );
  },
}).array('images', maxFiles);

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: `Each image must be ${Math.round(maxFileSizeBytes / 1024 / 1024)} MB or smaller.`,
  LIMIT_FILE_COUNT: `You can upload at most ${maxFiles} images at once.`,
  LIMIT_UNEXPECTED_FILE: `Send images in the "images" field (max ${maxFiles}).`,
};

/** Parses multipart "images" into req.files, turning multer errors into HttpErrors. */
export function uploadImages(req, res, next) {
  uploader(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return next(new HttpError(status, MULTER_MESSAGES[err.code] || err.message, err.code));
    }
    next(err);
  });
}
