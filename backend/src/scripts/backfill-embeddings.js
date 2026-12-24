import "dotenv/config";
import { safeExecute } from "../../db/config.js";
import { saveQuestionEmbedding } from "../services/questionEmbedding.service.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const questions = await safeExecute(
  `SELECT q.question_id, q.title, q.content
   FROM questions q
   LEFT JOIN question_vectors v ON v.question_id = q.question_id
   WHERE v.question_id IS NULL OR v.status <> 'ready'`,
);

console.log(`Questions to embed: ${questions.length}`);

for (const q of questions) {
  const ok = await saveQuestionEmbedding(q.question_id, q.title, q.content);
  console.log(`${ok ? "OK  " : "FAIL"} question ${q.question_id}: ${q.title}`);
  await sleep(500); // የ Gemini ገደብ እንዳንደርስ
}

console.log("Done");
process.exit(0);
