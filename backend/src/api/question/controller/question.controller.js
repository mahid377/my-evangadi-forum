import { StatusCodes } from "http-status-codes";
import {
  createQuestionService,
  getQuestionsService,
  getSingleQuestionService,
} from "../service/question.service.js";
import {
  searchQuestionsService,
  getSimilarQuestionsService,
} from "../service/questionSearch.service.js";
import {
  generateQuestionDraftCoachService,
  assessAnswerAgainstQuestionService,
} from "../../../services/geminiTextCoach.service.js";

export const createQuestionController = async (req, res) => {
  const { title, content } = req.body;

  const question = await createQuestionService({
    userId: req.user.id,
    title,
    content,
  });

  res.status(StatusCodes.CREATED).json({
    success: true,
    message: "Question posted successfully.",
    data: question,
  });
};

export const getQuestionsController = async (req, res) => {
  const { search, mine } = req.query;

  const questions = await getQuestionsService({
    userId: req.user.id,
    search: search || "",
    mine: mine === "true",
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Questions fetched successfully.",
    data: questions,
    meta: {
      limit: 100,
      total: questions.length,
      sortBy: "newest",
      sortOrder: "desc",
    },
  });
};

export const getSingleQuestionController = async (req, res) => {
  const { questionHash } = req.params;

  const { question, answers } = await getSingleQuestionService(questionHash);

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Question fetched successfully",
    question,
    answers,
    answersMeta: { limit: 100, total: answers.length },
  });
};

export const searchQuestionsController = async (req, res) => {
  const query = String(req.query.query).trim();
  const k = req.query.k !== undefined ? Number(req.query.k) : undefined;
  const threshold =
    req.query.threshold !== undefined ? Number(req.query.threshold) : undefined;

  const { data, meta } = await searchQuestionsService({ query, k, threshold });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Search results fetched successfully",
    data,
    meta,
  });
};

export const getSimilarQuestionsController = async (req, res) => {
  const { questionHash } = req.params;
  const k = req.query.k !== undefined ? Number(req.query.k) : undefined;
  const threshold =
    req.query.threshold !== undefined ? Number(req.query.threshold) : undefined;

  const { data, meta } = await getSimilarQuestionsService({
    questionHash,
    k,
    threshold,
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Similar questions fetched successfully",
    data,
    meta,
  });
};

// ✨ አዲስ፦ Draft Coach
export const generateQuestionDraftCoachController = async (req, res) => {
  const { title, content } = req.body;

  const data = await generateQuestionDraftCoachService({ title, content });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Draft suggestions generated",
    data,
  });
};

// ✨ አዲስ፦ Answer Fit
export const assessAnswerAgainstQuestionController = async (req, res) => {
  const { questionHash } = req.params;
  const { answerText } = req.body;

  const data = await assessAnswerAgainstQuestionService({
    questionHash,
    answerText,
  });

  res.status(StatusCodes.OK).json({
    success: true,
    message: "Answer fit assessed",
    data,
  });
};
