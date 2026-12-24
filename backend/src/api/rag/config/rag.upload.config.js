import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import multer from "multer";
import { BadRequestError } from "../../../utils/errors/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// backend/uploads
export const UPLOADS_ROOT = path.resolve(__dirname, "../../../../uploads");

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const storage = multer.diskStorage({
  // ለእያንዳንዱ ተጠቃሚ የራሱ አቃፊ፦ uploads/<userId>/
  destination(req, file, cb) {
    const userDir = path.join(UPLOADS_ROOT, String(req.user.id));
    fs.mkdirSync(userDir, { recursive: true });
    cb(null, userDir);
  },
  // ስም በዘፈቀደ ይሰጣል (ተመሳሳይ ስም ያላቸው ፋይሎች እንዳይደራረቡ)
  filename(req, file, cb) {
    const unique = crypto.randomBytes(6).toString("hex");
    cb(null, `${Date.now()}-${unique}.pdf`);
  },
});

function fileFilter(req, file, cb) {
  const isPdf =
    file.mimetype === "application/pdf" &&
    path.extname(file.originalname).toLowerCase() === ".pdf";

  if (!isPdf) {
    return cb(new BadRequestError("Only PDF files are allowed"));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
});

// ፋይሉ በ form-data "file" በሚባል ቁልፍ መላክ አለበት
export const uploadPdf = upload.single("file");

// የ multer ስህተቶችን ወደ { msg } ቅርጸት ይቀይራል
export const createDocumentMulterErrorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    let msg = err.message;
    if (err.code === "LIMIT_FILE_SIZE") msg = "PDF must be 10MB or smaller";
    if (err.code === "LIMIT_UNEXPECTED_FILE") {
      msg = "Send the PDF in a form-data field named 'file'";
    }
    return res.status(400).json({ msg });
  }
  next(err);
};
