import express from "express";
import {
  createQuestionValidation,
  getQuestionsValidation,
  getSingleQuestionValidation,
  searchQuestionsValidation,
  getSimilarQuestionsValidation,
  generateQuestionDraftCoachValidation,
  assessAnswerAgainstQuestionValidation,
} from "../validations/question.validation.js";
import {
  createQuestionController,
  getQuestionsController,
  getSingleQuestionController,
  searchQuestionsController,
  getSimilarQuestionsController,
  generateQuestionDraftCoachController,
  assessAnswerAgainstQuestionController,
} from "../controller/question.controller.js";

const router = express.Router();

router.post("/", createQuestionValidation, createQuestionController);
router.get("/", getQuestionsValidation, getQuestionsController);

// ⚠️ ቋሚ መንገዶች ("/search", "/draft-coach") ከ "/:questionHash" በፊት መሆን አለባቸው
router.get("/search", searchQuestionsValidation, searchQuestionsController);

router.post(
  "/draft-coach",
  generateQuestionDraftCoachValidation,
  generateQuestionDraftCoachController,
);

router.get(
  "/:questionHash/similar",
  getSimilarQuestionsValidation,
  getSimilarQuestionsController,
);

router.post(
  "/:questionHash/answer-fit",
  assessAnswerAgainstQuestionValidation,
  assessAnswerAgainstQuestionController,
);

router.get(
  "/:questionHash",
  getSingleQuestionValidation,
  getSingleQuestionController,
);

export default router;
