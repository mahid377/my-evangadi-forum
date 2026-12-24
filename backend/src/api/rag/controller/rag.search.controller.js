import { StatusCodes } from "http-status-codes";
import {
  searchInDocumentService,
  queryDocumentService,
} from "../service/rag.search.service.js";

// GET /api/rag/documents/:documentId/search?query=...&k=5
export const searchInDocumentController = async (req, res) => {
  const query = String(req.query.query).trim();
  const k = req.query.k !== undefined ? Number(req.query.k) : undefined;

  const data = await searchInDocumentService({
    documentId: Number(req.params.documentId),
    userId: req.user.id,
    query,
    k,
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Ranked chunk excerpts",
    data,
  });
};

// POST /api/rag/documents/:documentId/query
export const queryDocumentController = async (req, res) => {
  const data = await queryDocumentService({
    documentId: Number(req.params.documentId),
    userId: req.user.id,
    query: req.body.query,
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Answer and citations",
    data,
  });
};
