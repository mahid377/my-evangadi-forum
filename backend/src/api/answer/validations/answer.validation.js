import { body } from "express-validator";
import { validationErrorHandler } from "../../../middleware/validation-handler.js";

export const createAnswerValidation = [
  body("questionId")
    .isInt({ min: 1 })
    .withMessage("questionId must be a positive integer")
    .toInt(),
  body("content")
    .trim()
    .isLength({ min: 20 })
    .withMessage("Answer must be at least 20 characters"),
  validationErrorHandler,
];
