import "dotenv/config";
import { embedText } from "../services/gemini.service.js";

// ሁለቱም ቬክተሮች normalized ስለሆኑ dot product = cosine similarity
function dot(a, b) {
  return a.reduce((sum, v, i) => sum + v * b[i], 0);
}

console.log("Calling Gemini...");

const saved = await embedText("How do I connect React to Express?");
const similar = await embedText(
  "Calling my Node API from a React app",
  "RETRIEVAL_QUERY",
);
const different = await embedText(
  "What is the best recipe for injera?",
  "RETRIEVAL_QUERY",
);

console.log("Vector length:", saved.length);
console.log("Similar meaning  :", dot(saved, similar).toFixed(3));
console.log("Different meaning:", dot(saved, different).toFixed(3));
