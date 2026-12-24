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

// GET /api/rag/documents
async function listDocuments() {
  try {
    const response = await apiClient.get("/api/rag/documents");
    return response.data.data;
  } catch (error) {
    throw handleError(error);
  }
}

// POST /api/rag/documents  (PDF ማቀናበር ጊዜ ስለሚወስድ ረጅም timeout)
async function uploadPdf(file) {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await apiClient.post("/api/rag/documents", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 180000,
    });
    return response.data.data;
  } catch (error) {
    throw handleError(error);
  }
}

// DELETE /api/rag/documents/:documentId
async function deleteDocument(documentId) {
  try {
    await apiClient.delete(`/api/rag/documents/${documentId}`);
  } catch (error) {
    throw handleError(error);
  }
}

// GET /api/rag/documents/:documentId/search?query=...
async function searchInDocument(documentId, query, k = 5) {
  try {
    const response = await apiClient.get(
      `/api/rag/documents/${documentId}/search`,
      { params: { query, k }, timeout: 60000 },
    );
    return response.data.data; // { query, results }
  } catch (error) {
    throw handleError(error);
  }
}

// POST /api/rag/documents/:documentId/query
async function queryDocument(documentId, query) {
  try {
    const response = await apiClient.post(
      `/api/rag/documents/${documentId}/query`,
      { query },
      { timeout: 90000 },
    );
    return response.data.data; // { answer, citations, chunksUsed }
  } catch (error) {
    throw handleError(error);
  }
}

// GET /api/rag/documents/:documentId/file → ለ iframe የሚሆን ጊዜያዊ URL
// (iframe token መላክ ስለማይችል በ axios አምጥተን blob እናደርገዋለን)
async function fetchPdfObjectUrl(documentId) {
  try {
    const response = await apiClient.get(
      `/api/rag/documents/${documentId}/file`,
      { responseType: "blob", timeout: 60000 },
    );
    const blob = new Blob([response.data], { type: "application/pdf" });
    return URL.createObjectURL(blob);
  } catch (error) {
    throw handleError(error);
  }
}

export const ragService = {
  listDocuments,
  uploadPdf,
  deleteDocument,
  searchInDocument,
  queryDocument,
  fetchPdfObjectUrl,
};
