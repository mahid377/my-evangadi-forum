import { safeExecute } from "../../../../db/config.js";
import { NotFoundError } from "../../../utils/errors/index.js";
import { embedText } from "../../../services/gemini.service.js";

const DEFAULT_K = 5;

// .env ውስጥ ካለ ያንን ይወስዳል፣ ካልሆነ 0.75
function getDefaultThreshold() {
  const value = Number(process.env.RECOMMEND_THRESHOLD);
  return Number.isFinite(value) && value > 0 ? value : 0.75;
}

// ሁለቱም ቬክተሮች normalized ስለሆኑ dot product = cosine similarity
function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

// ከ database የመጣውን embedding ወደ ቁጥሮች ዝርዝር ይቀይራል
function parseEmbedding(raw) {
  if (!raw) return null;
  const value = typeof raw === "string" ? JSON.parse(raw) : raw;
  return Array.isArray(value) ? value : null;
}

// ውጤቶቹን በ score ደርድሮ፣ በ threshold አጣርቶ፣ ከፍተኛውን k ይመልሳል
function rankVectors(queryVector, rows, { k, threshold }) {
  const scored = [];

  for (const row of rows) {
    const vector = parseEmbedding(row.embedding);
    if (!vector || vector.length !== queryVector.length) continue;

    const score = dot(queryVector, vector);
    if (score >= threshold) {
      scored.push({ questionId: row.question_id, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

// የጥያቄዎቹን ዝርዝር መረጃ (ጸሐፊ፣ የመልስ ብዛት) ያመጣል
async function hydrate(scored) {
  if (scored.length === 0) return [];

  const ids = scored.map((item) => item.questionId);
  const placeholders = ids.map(() => "?").join(", ");

  const rows = await safeExecute(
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
      u.last_name,
      COUNT(a.question_id) AS answer_count
    FROM questions q
    JOIN users u ON u.user_id = q.user_id
    LEFT JOIN answers a ON a.question_id = q.question_id
    WHERE q.question_id IN (${placeholders})
    GROUP BY q.question_id, u.user_id
    `,
    ids,
  );

  const byId = new Map(rows.map((row) => [row.question_id, row]));

  return scored
    .map(({ questionId, score }) => {
      const row = byId.get(questionId);
      if (!row) return null;

      return {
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
        score: Number(score.toFixed(4)),
      };
    })
    .filter(Boolean);
}

// AI-3፦ በትርጉም መፈለግ
export const searchQuestionsService = async ({ query, k, threshold }) => {
  const limit = k ?? DEFAULT_K;
  const minScore = threshold ?? getDefaultThreshold();

  const queryVector = await embedText(query, "RETRIEVAL_QUERY");

  const rows = await safeExecute(
    "SELECT question_id, embedding FROM question_vectors WHERE status = 'ready'",
  );

  const scored = rankVectors(queryVector, rows, {
    k: limit,
    threshold: minScore,
  });
  const data = await hydrate(scored);

  return {
    data,
    meta: {
      total: data.length,
      k: limit,
      threshold: minScore,
      query,
      questionHash: null,
    },
  };
};

// AI-4፦ ከአንድ ጥያቄ ጋር ተመሳሳይ ጥያቄዎች
export const getSimilarQuestionsService = async ({
  questionHash,
  k,
  threshold,
}) => {
  const limit = k ?? DEFAULT_K;
  const minScore = threshold ?? getDefaultThreshold();

  const sourceRows = await safeExecute(
    `
    SELECT q.question_id, v.embedding
    FROM questions q
    LEFT JOIN question_vectors v
      ON v.question_id = q.question_id AND v.status = 'ready'
    WHERE q.question_hash = ?
    `,
    [questionHash],
  );

  if (sourceRows.length === 0) {
    throw new NotFoundError("Question not found");
  }

  const source = sourceRows[0];
  const sourceVector = parseEmbedding(source.embedding);

  const meta = {
    total: 0,
    k: limit,
    threshold: minScore,
    query: null,
    questionHash,
  };

  // ጥያቄው ገና embedding ከሌለው ባዶ ዝርዝር እንመልሳለን
  if (!sourceVector) {
    return { data: [], meta };
  }

  const rows = await safeExecute(
    `SELECT question_id, embedding
     FROM question_vectors
     WHERE status = 'ready' AND question_id <> ?`,
    [source.question_id],
  );

  const scored = rankVectors(sourceVector, rows, {
    k: limit,
    threshold: minScore,
  });
  const data = await hydrate(scored);

  return { data, meta: { ...meta, total: data.length } };
};
