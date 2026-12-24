import { param, query, body } from "express-validator";
import { validationErrorHandler } from "../../../middleware/validation-handler.js";

const documentIdRule = param("documentId")
  .isInt({ min: 1 })
  .withMessage("documentId must be a positive integer");

export const documentIdParamValidation = [
  documentIdRule,
  validationErrorHandler,
];

// GET /documents/:documentId/search
export const searchInDocumentValidation = [
  documentIdRule,
  query("query")
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage("Query must be between 3 and 500 characters"),
  query("k")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("k must be an integer between 1 and 20"),
  validationErrorHandler,
];

// POST /documents/:documentId/query
export const queryDocumentValidation = [
  documentIdRule,
  body("query")
    .trim()
    .isLength({ min: 3, max: 1000 })
    .withMessage("Query must be between 3 and 1000 characters"),
  validationErrorHandler,
];
