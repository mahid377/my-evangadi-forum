import { safeExecute } from "../../db/config.js";
import { embedText } from "./gemini.service.js";

// ለ embedding የሚሄደው ጽሑፍ፦ ርዕስ + ይዘት (ረጅም ከሆነ ይቆረጣል)
export function buildSourceText(title, content) {
  return `${title}\n${content}`.slice(0, 3000);
}

// ጥያቄውን embed አድርጎ በ question_vectors ውስጥ ያስቀምጣል።
// ፈጽሞ error አይወረውርም፤ ጥያቄ መፍጠር በ AI ምክንያት መበላሸት የለበትም።
export async function saveQuestionEmbedding(questionId, title, content) {
  const sourceText = buildSourceText(title, content);

  try {
    const vector = await embedText(sourceText, "RETRIEVAL_DOCUMENT");

    await safeExecute(
      `INSERT INTO question_vectors (question_id, source_text, embedding, status)
       VALUES (?, ?, ?, 'ready')
       ON DUPLICATE KEY UPDATE
         source_text = VALUES(source_text),
         embedding = VALUES(embedding),
         status = 'ready'`,
      [questionId, sourceText, JSON.stringify(vector)],
    );
    return true;
  } catch (error) {
    console.error(
      `Embedding failed for question ${questionId}:`,
      error.message,
    );

    try {
      await safeExecute(
        `INSERT INTO question_vectors (question_id, source_text, embedding, status)
         VALUES (?, ?, NULL, 'failed')
         ON DUPLICATE KEY UPDATE status = 'failed'`,
        [questionId, sourceText],
      );
    } catch (dbError) {
      console.error("Could not mark embedding as failed:", dbError.message);
    }
    return false;
  }
}
