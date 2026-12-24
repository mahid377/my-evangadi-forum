import { body, query, param } from "express-validator";
import { validationErrorHandler } from "../../../middleware/validation-handler.js";

export const createQuestionValidation = [
  body("title")
    .trim()
    .isLength({ min: 5, max: 255 })
    .withMessage("Title must be between 5 and 255 characters"),
  body("content")
    .trim()
    .isLength({ min: 10 })
    .withMessage("Content must be at least 10 characters"),
  validationErrorHandler,
];

export const getQuestionsValidation = [
  query("search")
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage("Search must be at most 255 characters"),
  query("mine")
    .optional()
    .isBoolean()
    .withMessage("mine must be true or false"),
  validationErrorHandler,
];

export const getSingleQuestionValidation = [
  param("questionHash")
    .matches(/^[a-f0-9]{16}$/)
    .withMessage("Invalid question hash format"),
  validationErrorHandler,
];

export const searchQuestionsValidation = [
  query("query")
    .trim()
    .isLength({ min: 5, max: 255 })
    .withMessage("Query must be between 5 and 255 characters"),
  query("k")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("k must be an integer between 1 and 20"),
  query("threshold")
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage("threshold must be a number between 0 and 1"),
  validationErrorHandler,
];

export const getSimilarQuestionsValidation = [
  param("questionHash")
    .matches(/^[a-f0-9]{16}$/)
    .withMessage("Invalid question hash format"),
  query("k")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("k must be an integer between 1 and 20"),
  query("threshold")
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage("threshold must be a number between 0 and 1"),
  validationErrorHandler,
];

// ✨ አዲስ፦ Draft Coach
export const generateQuestionDraftCoachValidation = [
  body("title")
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage("Title must be at most 255 characters"),
  body("content")
    .trim()
    .isLength({ min: 10 })
    .withMessage("Content must be at least 10 characters"),
  validationErrorHandler,
];

// ✨ አዲስ፦ Answer Fit
export const assessAnswerAgainstQuestionValidation = [
  param("questionHash")
    .matches(/^[a-f0-9]{16}$/)
    .withMessage("Invalid question hash format"),
  body("answerText")
    .trim()
    .isLength({ min: 20 })
    .withMessage("Answer must be at least 20 characters"),
  validationErrorHandler,
];
