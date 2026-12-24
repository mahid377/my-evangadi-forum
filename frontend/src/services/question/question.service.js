import { apiClient } from "../core/api.client.js";

// ከ backend የሚመጣ ስህተትን ወደ ግልጽ መልእክት ይቀይራል
function handleError(error) {
  if (!error.response) {
    if (error.code === "ECONNABORTED") {
      return new Error("Request timed out. Please try again.");
    }
    return new Error(
      "Unable to connect to server. Please check your connection.",
    );
  }

  if (error.response.status === 500) {
    return new Error(
      "Something went wrong on our end. Please try again later.",
    );
  }
  return new Error(error.response.data?.msg || "An unexpected error occurred.");
}

// GET /api/questions  (?search=...&mine=true)
async function getQuestions({ search = "", mine = false } = {}) {
  try {
    const params = {};
    if (search) params.search = search;
    if (mine) params.mine = true;

    const response = await apiClient.get("/api/questions", { params });
    return { questions: response.data.data, meta: response.data.meta };
  } catch (error) {
    throw handleError(error);
  }
}

// GET /api/questions/:questionHash
async function getQuestion(questionHash) {
  try {
    const response = await apiClient.get(`/api/questions/${questionHash}`);
    return {
      question: response.data.question,
      answers: response.data.answers,
    };
  } catch (error) {
    throw handleError(error);
  }
}

// POST /api/questions
async function createQuestion({ title, content }) {
  try {
    const response = await apiClient.post("/api/questions", { title, content });
    return response.data.data;
  } catch (error) {
    throw handleError(error);
  }
}

// POST /api/answers
async function createAnswer({ questionId, content }) {
  try {
    const response = await apiClient.post("/api/answers", {
      questionId,
      content,
    });
    return response.data.data;
  } catch (error) {
    throw handleError(error);
  }
}

// ===== AI ተግባራት =====

// GET /api/questions/search?query=...  (በትርጉም መፈለግ)
async function searchQuestionsSemantic({ query, k, threshold } = {}) {
  try {
    const params = { query };
    if (k !== undefined) params.k = k;
    if (threshold !== undefined) params.threshold = threshold;

    const response = await apiClient.get("/api/questions/search", { params });
    return { questions: response.data.data, meta: response.data.meta };
  } catch (error) {
    throw handleError(error);
  }
}

// GET /api/questions/:questionHash/similar  (ተመሳሳይ ጥያቄዎች)
async function getSimilarQuestions(questionHash, { k, threshold } = {}) {
  try {
    const params = {};
    if (k !== undefined) params.k = k;
    if (threshold !== undefined) params.threshold = threshold;

    const response = await apiClient.get(
      `/api/questions/${questionHash}/similar`,
      { params },
    );
    return { questions: response.data.data, meta: response.data.meta };
  } catch (error) {
    throw handleError(error);
  }
}

// POST /api/questions/draft-coach  (የጥያቄ ረቂቅ ምክር) → string[]
async function getDraftCoachTips({ title, content }) {
  try {
    const body = { content };
    if (title) body.title = title;

    const response = await apiClient.post("/api/questions/draft-coach", body);
    return response.data.data.tips;
  } catch (error) {
    throw handleError(error);
  }
}

// POST /api/questions/:questionHash/answer-fit  → { level, note }
async function assessAnswerFit(questionHash, answerText) {
  try {
    const response = await apiClient.post(
      `/api/questions/${questionHash}/answer-fit`,
      { answerText },
    );
    return response.data.data;
  } catch (error) {
    throw handleError(error);
  }
}

export const questionService = {
  getQuestions,
  getQuestion,
  createQuestion,
  createAnswer,
  searchQuestionsSemantic,
  getSimilarQuestions,
  getDraftCoachTips,
  assessAnswerFit,
};
