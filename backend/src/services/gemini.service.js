import { GoogleGenAI } from "@google/genai";

const EMBED_DIMENSIONS = 768;
const EMBED_BATCH_SIZE = 20;
const RETRYABLE_STATUS = [429, 500, 502, 503, 504];

let client = null;

// የ Gemini ደንበኛ (አንድ ጊዜ ብቻ ይፈጠራል)
function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in .env");
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

// ጊዜያዊ ስህተት (መጨናነቅ፣ ገደብ) ሲመጣ እስከ 3 ጊዜ እንደገና ይሞክራል
async function withRetry(fn, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const retryable = RETRYABLE_STATUS.includes(error?.status);
      if (!retryable || attempt === attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
  throw lastError;
}

// ቬክተሩን ርዝመቱ 1 እንዲሆን ያደርጋል (ከዚያ dot product = cosine similarity)
function normalize(vector) {
  const length = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  if (length === 0) return vector;
  return vector.map((v) => v / length);
}

function embedModel() {
  return process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001";
}

// አንድ ጽሑፍን ወደ ቁጥሮች ዝርዝር (embedding) ይቀይራል
// taskType: "RETRIEVAL_DOCUMENT" (የምናስቀምጠው) ወይም "RETRIEVAL_QUERY" (የምንፈልገው)
export async function embedText(text, taskType = "RETRIEVAL_DOCUMENT") {
  const response = await withRetry(() =>
    getClient().models.embedContent({
      model: embedModel(),
      contents: text,
      config: { taskType, outputDimensionality: EMBED_DIMENSIONS },
    }),
  );

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error("Gemini returned an empty embedding");
  }
  return normalize(values);
}

// ብዙ ጽሑፎችን በቡድን (batch) embed ያደርጋል፣ ቅደም ተከተሉን ይጠብቃል
export async function embedTexts(texts, taskType = "RETRIEVAL_DOCUMENT") {
  const results = [];

  for (let i = 0; i < texts.length; i += EMBED_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBED_BATCH_SIZE);

    const response = await withRetry(() =>
      getClient().models.embedContent({
        model: embedModel(),
        contents: batch,
        config: { taskType, outputDimensionality: EMBED_DIMENSIONS },
      }),
    );

    const embeddings = response.embeddings || [];
    if (embeddings.length !== batch.length) {
      throw new Error("Gemini returned an unexpected number of embeddings");
    }
    for (const item of embeddings) {
      if (!item.values || item.values.length === 0) {
        throw new Error("Gemini returned an empty embedding");
      }
      results.push(normalize(item.values));
    }
  }

  return results;
}

// AI-ው መልሱን በ JSON ብቻ እንዲሰጥ ጠይቆ፣ ወደ object ይቀይረዋል
export async function generateJson(prompt, systemInstruction) {
  const response = await withRetry(() =>
    getClient().models.generateContent({
      model: process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    }),
  );

  const raw = (response.text || "").trim();

  // አንዳንድ ጊዜ ```json ... ``` ጨምሮ ይመልሳል፣ እናስወግዳለን
  const cleaned = raw
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error("AI returned an invalid response");
  }
}
