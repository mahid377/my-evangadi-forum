import { safeExecute } from "../../../../db/config.js";
import { BadRequestError } from "../../../utils/errors/index.js";
import { embedText } from "../../../services/gemini.service.js";
import { answerFromRagChunksService } from "../../../services/ragAnswer.service.js";
import { assertOwnedDocument } from "./rag.service.js";

const DEFAULT_K = 5;
const QUERY_K = 4;
const NOT_FOUND_ANSWER =
  "I could not find anything about this in the document.";

// ዝቅተኛ ተዛማጅነት (.env ውስጥ RAG_MIN_SCORE ብለህ መቀየር ትችላለህ)
function getMinScore() {
  const value = Number(process.env.RAG_MIN_SCORE);
  return Number.isFinite(value) && value > 0 ? value : 0.5;
}

// ሁለቱም ቬክተሮች normalized ስለሆኑ dot product = cosine similarity
function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

function parseEmbedding(raw) {
  if (!raw) return null;
  const value = typeof raw === "string" ? JSON.parse(raw) : raw;
  return Array.isArray(value) ? value : null;
}

// የሰነዱ ባለቤት መሆንን እና ዝግጁ መሆኑን አረጋግጦ፣ ከጥያቄው ጋር የሚዛመዱ chunks ያመጣል
async function findRelevantChunks({ documentId, userId, query, k }) {
  const document = await assertOwnedDocument(documentId, userId);

  if (document.status !== "ready") {
    throw new BadRequestError(
      `Document is not ready yet (status: ${document.status})`,
    );
  }

  const queryVector = await embedText(query, "RETRIEVAL_QUERY");

  const rows = await safeExecute(
    `SELECT c.chunk_id, c.chunk_index, c.content, c.page_start, c.page_end, v.embedding
     FROM document_chunks c
     JOIN document_chunk_vectors v
       ON v.chunk_id = c.chunk_id AND v.status = 'ready'
     WHERE c.document_id = ?`,
    [documentId],
  );

  const threshold = getMinScore();
  const scored = [];

  for (const row of rows) {
    const vector = parseEmbedding(row.embedding);
    if (!vector || vector.length !== queryVector.length) continue;

    const score = dot(queryVector, vector);
    if (score >= threshold) {
      scored.push({
        chunkId: Number(row.chunk_id),
        chunkIndex: row.chunk_index,
        content: row.content,
        pageStart: row.page_start,
        pageEnd: row.page_end,
        score,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, k);
}

// ---------- M3-4፦ በ PDF ውስጥ መፈለግ ----------
export const searchInDocumentService = async ({
  documentId,
  userId,
  query,
  k,
}) => {
  const chunks = await findRelevantChunks({
    documentId,
    userId,
    query,
    k: k ?? DEFAULT_K,
  });

  return {
    query,
    results: chunks.map((chunk) => ({
      chunkId: chunk.chunkId,
      chunkIndex: chunk.chunkIndex,
      score: Number(chunk.score.toFixed(4)),
      excerpt: chunk.content.slice(0, 800),
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
    })),
  };
};

// ---------- M3-5፦ ከ PDF ብቻ ተመስርቶ AI መልስ ----------
export const queryDocumentService = async ({ documentId, userId, query }) => {
  const chunks = await findRelevantChunks({
    documentId,
    userId,
    query,
    k: QUERY_K,
  });

  // ምንም ተዛማጅ ቁርጥራጭ ከሌለ AI ን መጥራት አያስፈልግም
  if (chunks.length === 0) {
    return { answer: NOT_FOUND_ANSWER, citations: [], chunksUsed: [] };
  }

  const { answer, usedRefs } = await answerFromRagChunksService({
    query,
    chunks,
  });

  const citations = [];
  const seen = new Set();

  for (const ref of usedRefs) {
    const chunk = chunks[ref - 1];
    if (!chunk || seen.has(ref)) continue;
    seen.add(ref);
    citations.push({
      ref,
      chunkIndex: chunk.chunkIndex,
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
    });
  }

  const chunksUsed = citations.length
    ? citations.map((citation) => chunks[citation.ref - 1].chunkId)
    : chunks.map((chunk) => chunk.chunkId);

  return { answer, citations, chunksUsed };
};
