import { safeExecute } from "../../../../db/config.js";
import { BadRequestError, NotFoundError } from "../../../utils/errors/index.js";

export const createAnswerService = async ({ userId, questionId, content }) => {
  // 1. ጥያቄው መኖሩን እና ባለቤቱን አረጋግጥ
  const questionRows = await safeExecute(
    "SELECT question_id, user_id FROM questions WHERE question_id = ?",
    [questionId],
  );

  if (questionRows.length === 0) {
    throw new NotFoundError("Question not found");
  }

  // 2. self-answer እንዳይፈጸም አረጋግጥ
  if (questionRows[0].user_id === userId) {
    throw new BadRequestError("You cannot answer your own question");
  }

  // 3. put the answer in the database
  const result = await safeExecute(
    "INSERT INTO answers (question_id, user_id, content) VALUES (?, ?, ?)",
    [questionId, userId, content],
  );

  
  const rows = await safeExecute(
    `
    SELECT
      a.answer_id,
      a.question_id,
      a.content,
      a.created_at,
      a.updated_at,
      u.user_id AS author_id,
      u.first_name,
      u.last_name
    FROM answers a
    JOIN users u ON u.user_id = a.user_id
    WHERE a.answer_id = ?
    `,
    [result.insertId],
  );

  const row = rows[0];

  return {
    id: row.answer_id,
    questionId: row.question_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    author: {
      id: row.author_id,
      firstName: row.first_name,
      lastName: row.last_name,
    },
  };
};
