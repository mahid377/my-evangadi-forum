import express from "express";
import {
  uploadPdf,
  createDocumentMulterErrorHandler,
} from "../config/rag.upload.config.js";
import {
  documentIdParamValidation,
  searchInDocumentValidation,
  queryDocumentValidation,
} from "../validations/rag.validation.js";
import {
  createDocumentController,
  listDocumentsController,
  getDocumentMetaController,
  getDocumentFileController,
  deleteDocumentController,
} from "../controller/rag.controller.js";
import {
  searchInDocumentController,
  queryDocumentController,
} from "../controller/rag.search.controller.js";

const router = express.Router();

// POST /api/rag/documents  (PDF መጫን)
router.post(
  "/documents",
  uploadPdf,
  createDocumentMulterErrorHandler,
  createDocumentController,
);

// GET /api/rag/documents  (ዝርዝር)
router.get("/documents", listDocumentsController);

// GET /api/rag/documents/:documentId  (መረጃ)
router.get(
  "/documents/:documentId",
  documentIdParamValidation,
  getDocumentMetaController,
);

// GET /api/rag/documents/:documentId/file  (PDF ፋይል)
router.get(
  "/documents/:documentId/file",
  documentIdParamValidation,
  getDocumentFileController,
);

// GET /api/rag/documents/:documentId/search  (በ PDF ውስጥ መፈለግ)
router.get(
  "/documents/:documentId/search",
  searchInDocumentValidation,
  searchInDocumentController,
);

// POST /api/rag/documents/:documentId/query  (AI መልስ ከ PDF)
router.post(
  "/documents/:documentId/query",
  queryDocumentValidation,
  queryDocumentController,
);

// DELETE /api/rag/documents/:documentId  (መሰረዝ)
router.delete(
  "/documents/:documentId",
  documentIdParamValidation,
  deleteDocumentController,
);

export default router;
