import crypto from "crypto";
import { safeExecute } from "../../../../db/config.js";
import { NotFoundError } from "../../../utils/errors/index.js";
import { saveQuestionEmbedding } from "../../../services/questionEmbedding.service.js"; // ✨ አዲስ

export const createQuestionService = async ({ userId, title, content }) => {
  const questionHash = crypto.randomBytes(8).toString("hex");

  const result = await safeExecute(
    "INSERT INTO questions (question_hash, user_id, title, content) VALUES (?, ?, ?, ?)",
    [questionHash, userId, title, content],
  );

  // ✨ አዲስ፦ ጥያቄውን embed አድርጎ ያስቀምጣል (ቢወድቅ ጥያቄው አይበላሽም)
  await saveQuestionEmbedding(result.insertId, title, content);

  return {
    id: result.insertId,
    questionHash,
    title,
    content,
    userId,
  };
};

export const getQuestionsService = async ({ userId, search, mine }) => {
  const conditions = [];
  const params = [];

  if (mine) {
    conditions.push("q.user_id = ?");
    params.push(userId);
  }

  if (search) {
    conditions.push("(q.title LIKE ? OR q.content LIKE ?)");
    const term = `%${search}%`;
    params.push(term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const sql = `
    SELECT
      q.question_id,
      q.question_hash,
      q.title,
      q.content,
      q.created_at,
      q.updated_at,
      u.user_id AS author_id,
      u.first_name,
      u.last_name,
      COUNT(a.question_id) AS answer_count
    FROM questions q
    JOIN users u ON u.user_id = q.user_id
    LEFT JOIN answers a ON a.question_id = q.question_id
    ${where}
    GROUP BY q.question_id, u.user_id
    ORDER BY q.created_at DESC
    LIMIT 100
  `;

  const rows = await safeExecute(sql, params);

  return rows.map((row) => ({
    id: row.question_id,
    questionHash: row.question_hash,
    title: row.title,
    content: row.content,
    answerCount: Number(row.answer_count),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      id: row.author_id,
      firstName: row.first_name,
      lastName: row.last_name,
    },
  }));
};

export const getSingleQuestionService = async (questionHash) => {
  // 1. ጥያቄውን ከጸሐፊው ጋር አምጣ
  const questionRows = await safeExecute(
    `
    SELECT
      q.question_id,
      q.question_hash,
      q.title,
      q.content,
      q.created_at,
      q.updated_at,
      u.user_id AS author_id,
      u.first_name,
      u.last_name
    FROM questions q
    JOIN users u ON u.user_id = q.user_id
    WHERE q.question_hash = ?
    `,
    [questionHash],
  );

  if (questionRows.length === 0) {
    throw new NotFoundError("Question not found");
  }

  const q = questionRows[0];

  // 2. መልሶቹን ከጸሐፊዎቻቸው ጋር አምጣ
  const answerRows = await safeExecute(
    `
    SELECT
      a.answer_id,
      a.content,
      a.created_at,
      a.updated_at,
      u.user_id AS author_id,
      u.first_name,
      u.last_name
    FROM answers a
    JOIN users u ON u.user_id = a.user_id
    WHERE a.question_id = ?
    ORDER BY a.created_at ASC
    LIMIT 100
    `,
    [q.question_id],
  );

  const answers = answerRows.map((row) => ({
    id: row.answer_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      id: row.author_id,
      firstName: row.first_name,
      lastName: row.last_name,
    },
  }));

  return {
    question: {
      id: q.question_id,
      questionHash: q.question_hash,
      title: q.title,
      content: q.content,
      answerCount: answers.length,
      createdAt: q.created_at,
      updatedAt: q.updated_at,
      author: {
        id: q.author_id,
        firstName: q.first_name,
        lastName: q.last_name,
      },
    },
    answers,
  };
};
