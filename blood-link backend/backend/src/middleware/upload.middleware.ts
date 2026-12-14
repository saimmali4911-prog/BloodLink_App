import multer from "multer";
import { AppError } from "../utils/AppError";

export const MAX_REPORT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_REPORT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_REPORT_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_REPORT_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          "Invalid file type. Only PDF, JPG, and PNG files are allowed",
          400
        )
      );
      return;
    }
    cb(null, true);
  },
});

export const uploadReportMiddleware = upload.single("file");
