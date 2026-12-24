import { StatusCodes } from "http-status-codes";
import { BadRequestError } from "../../../utils/errors/index.js";
import {
  createDocumentFromUploadService,
  listDocumentsForUserService,
  getDocumentMetaService,
  getDocumentFilePathService,
  deleteDocumentService,
} from "../service/rag.service.js";

export const createDocumentController = async (req, res) => {
  if (!req.file) {
    throw new BadRequestError(
      "PDF file is required. Send it in a form-data field named 'file'.",
    );
  }

  const document = await createDocumentFromUploadService({
    userId: req.user.id,
    file: req.file,
  });

  res.status(StatusCodes.CREATED).json({
    success: true,
    message:
      document.status === "ready"
        ? "Document uploaded and processed."
        : "Document uploaded but processing failed.",
    data: document,
  });
};

// GET /api/rag/documents
export const listDocumentsController = async (req, res) => {
  const documents = await listDocumentsForUserService(req.user.id);

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Documents fetched successfully.",
    data: documents,
  });
};

// GET /api/rag/documents/:documentId
export const getDocumentMetaController = async (req, res) => {
  const document = await getDocumentMetaService({
    documentId: Number(req.params.documentId),
    userId: req.user.id,
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Document fetched successfully.",
    data: document,
  });
};

// GET /api/rag/documents/:documentId/file
export const getDocumentFileController = async (req, res, next) => {
  const filePath = await getDocumentFilePathService({
    documentId: Number(req.params.documentId),
    userId: req.user.id,
  });

  res.type("application/pdf");
  res.sendFile(filePath, (error) => {
    if (error && !res.headersSent) next(error);
  });
};

// DELETE /api/rag/documents/:documentId
export const deleteDocumentController = async (req, res) => {
  const result = await deleteDocumentService({
    documentId: Number(req.params.documentId),
    userId: req.user.id,
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Document deleted successfully.",
    data: result,
  });
};
