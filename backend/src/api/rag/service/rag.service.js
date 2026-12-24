import fs from "fs/promises";
import path from "path";
import { PDFParse } from "pdf-parse";
import { safeExecute } from "../../../../db/config.js";
import { NotFoundError } from "../../../utils/errors/index.js";
import { embedTexts } from "../../../services/gemini.service.js";
import { chunkPages } from "../../../services/textChunker.js";
import { UPLOADS_ROOT } from "../config/rag.upload.config.js";

const MAX_CHUNKS = 400;

// ከ PDF ፋይል ገጽ በገጽ ጽሑፍ ያወጣል
async function extractPages(filePath) {
  const buffer = await fs.readFile(filePath);
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    return result.pages || [];
  } finally {
    await parser.destroy();
  }
}

async function getDocumentRow(documentId) {
  const rows = await safeExecute(
    "SELECT * FROM documents WHERE document_id = ?",
    [documentId],
  );
  return rows[0];
}

// ሰነዱ የዚህ ተጠቃሚ መሆኑን ያረጋግጣል፣ አለበለዚያ 404
// (የሌላ ሰው ሰነድ መኖሩን እንኳ አንገልጽም)
export const assertOwnedDocument = async (documentId, userId) => {
  const rows = await safeExecute(
    "SELECT * FROM documents WHERE document_id = ? AND user_id = ?",
    [documentId, userId],
  );

  if (rows.length === 0) {
    throw new NotFoundError("Document not found");
  }
  return rows[0];
};

// ተጭኖ የመጣውን PDF ያስቀምጣል፣ ያነባል፣ ወደ chunks ከፍሎ embed ያደርጋል
export const createDocumentFromUploadService = async ({ userId, file }) => {
  // storage_path፦ ከ uploads/ አንጻር ("3/1234-abc.pdf")
  const storagePath = `${userId}/${file.filename}`;

  const insertResult = await safeExecute(
    `INSERT INTO documents (user_id, title, mime_type, storage_path, byte_size, status)
     VALUES (?, ?, ?, ?, ?, 'processing')`,
    [userId, file.originalname, file.mimetype, storagePath, file.size],
  );
  const documentId = insertResult.insertId;

  try {
    // 1. ጽሑፍ ማውጣት
    const pages = await extractPages(file.path);

    // 2. ወደ chunks መክፈል
    const chunks = chunkPages(pages);
    if (chunks.length === 0) {
      throw new Error(
        "No readable text found in this PDF. Scanned image PDFs are not supported.",
      );
    }
    if (chunks.length > MAX_CHUNKS) {
      throw new Error(
        `This PDF is too large to process (limit is ${MAX_CHUNKS} sections).`,
      );
    }

    // 3. ለሁሉም chunks embeddings
    const vectors = await embedTexts(
      chunks.map((chunk) => chunk.content),
      "RETRIEVAL_DOCUMENT",
    );

    // 4. chunks እና vectors ማስቀመጥ
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      const chunkResult = await safeExecute(
        `INSERT INTO document_chunks (document_id, chunk_index, content, page_start, page_end)
         VALUES (?, ?, ?, ?, ?)`,
        [documentId, i, chunk.content, chunk.pageStart, chunk.pageEnd],
      );

      await safeExecute(
        `INSERT INTO document_chunk_vectors (chunk_id, source_text, embedding, status)
         VALUES (?, ?, ?, 'ready')`,
        [chunkResult.insertId, chunk.content, JSON.stringify(vectors[i])],
      );
    }

    await safeExecute(
      "UPDATE documents SET status = 'ready', error_message = NULL WHERE document_id = ?",
      [documentId],
    );
  } catch (error) {
    console.error(`RAG processing failed for document ${documentId}:`, error);

    // ግማሽ የገቡ chunks ይጠፋሉ፣ ሰነዱ "failed" ተብሎ ይመዘገባል
    await safeExecute("DELETE FROM document_chunks WHERE document_id = ?", [
      documentId,
    ]);
    await safeExecute(
      "UPDATE documents SET status = 'failed', error_message = ? WHERE document_id = ?",
      [String(error.message).slice(0, 500), documentId],
    );
  }

  return getDocumentRow(documentId);
};

// የተጠቃሚውን ሰነዶች ዝርዝር (አዲሱ መጀመሪያ)
export const listDocumentsForUserService = async (userId) => {
  const rows = await safeExecute(
    `SELECT document_id, title, mime_type, byte_size, status, error_message,
            created_at, updated_at
     FROM documents
     WHERE user_id = ?
     ORDER BY created_at DESC, document_id DESC`,
    [userId],
  );
  return rows;
};

// የአንድ ሰነድ መረጃ
export const getDocumentMetaService = async ({ documentId, userId }) => {
  return assertOwnedDocument(documentId, userId);
};

// የ PDF ፋይሉ በዲስክ ላይ ያለበት ሙሉ መንገድ
export const getDocumentFilePathService = async ({ documentId, userId }) => {
  const document = await assertOwnedDocument(documentId, userId);

  const absolutePath = path.resolve(UPLOADS_ROOT, document.storage_path);

  // ደህንነት፦ ፋይሉ ከ uploads አቃፊ ውጭ መሆን የለበትም
  if (!absolutePath.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new NotFoundError("Document file not found");
  }

  try {
    await fs.access(absolutePath);
  } catch {
    throw new NotFoundError("Document file not found on disk");
  }

  return absolutePath;
};

// ሰነዱን መሰረዝ (ዳታቤዝ + ፋይል)
export const deleteDocumentService = async ({ documentId, userId }) => {
  const document = await assertOwnedDocument(documentId, userId);

  // ዳታቤዝ፦ chunks እና vectors በ CASCADE አብረው ይጠፋሉ
  await safeExecute("DELETE FROM documents WHERE document_id = ?", [
    documentId,
  ]);

  // ዲስክ፦ ፋይሉ አስቀድሞ ከጠፋ ችግር የለውም
  try {
    await fs.unlink(path.resolve(UPLOADS_ROOT, document.storage_path));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error(`Could not delete file for document ${documentId}:`, error);
    }
  }

  return { id: documentId };
};
