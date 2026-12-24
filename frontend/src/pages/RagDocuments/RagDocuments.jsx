import { useCallback, useEffect, useRef, useState } from "react";
import { FileUp, FileText, Upload, Trash2, Sparkles } from "lucide-react";
import { ragService } from "../../services/rag/rag.service.js";
import RagAnswerBody from "../../components/RagAnswerBody/RagAnswerBody";
import styles from "./RagDocuments.module.css";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const QUERY_MIN = 3;

function formatSize(bytes) {
  const n = Number(bytes);
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatPages(item) {
  if (item.pageStart == null) return "";
  return item.pageStart === item.pageEnd
    ? `page ${item.pageStart}`
    : `pages ${item.pageStart}–${item.pageEnd}`;
}

function StatusBadge({ status }) {
  const cls =
    status === "ready"
      ? styles.ready
      : status === "failed"
        ? styles.failed
        : styles.processing;
  return <span className={`${styles.badge} ${cls}`}>{status}</span>;
}

export default function RagDocuments() {
  const fileInputRef = useRef(null);

  // ዝርዝር
  const [documents, setDocuments] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");

  // መጫን
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // የተመረጠ ሰነድ
  const [activeId, setActiveId] = useState(null);

  // Search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [searchError, setSearchError] = useState("");

  // Ask AI
  const [askQuery, setAskQuery] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [askResult, setAskResult] = useState(null);
  const [askError, setAskError] = useState("");

  // Preview (Reader)
  const [pdfUrl, setPdfUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const activeDoc = documents.find((d) => d.document_id === activeId) || null;
  const activeStatus = activeDoc?.status;

  // ===== ዝርዝር ማምጣት =====
  const loadDocuments = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setListLoading(true);
      setListError("");
    }
    try {
      const docs = await ragService.listDocuments();
      setDocuments(docs);
    } catch (err) {
      if (!silent) setListError(err.message || "Could not load documents.");
    } finally {
      if (!silent) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  // "processing" ላይ ያለ ሰነድ ካለ በየ 3 ሰከንዱ አድስ
  const hasProcessing = documents.some((d) => d.status === "processing");
  useEffect(() => {
    if (!hasProcessing) return undefined;
    const timer = setInterval(() => loadDocuments({ silent: true }), 3000);
    return () => clearInterval(timer);
  }, [hasProcessing, loadDocuments]);

  // ===== Reader፦ ሰነድ ሲመረጥ (እና ready ሲሆን) PDF አምጣ =====
  useEffect(() => {
    if (!activeId || activeStatus !== "ready") {
      setPdfUrl("");
      return undefined;
    }

    let cancelled = false;
    let objectUrl = "";

    setPreviewLoading(true);
    setPreviewError("");
    setPdfUrl("");

    ragService
      .fetchPdfObjectUrl(activeId)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setPdfUrl(url);
      })
      .catch((err) => {
        if (!cancelled) setPreviewError(err.message);
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activeId, activeStatus]);

  // ===== ሰነድ መምረጥ =====
  function selectDocument(id) {
    setActiveId(id);
    setSearchQuery("");
    setSearchResults(null);
    setSearchError("");
    setAskQuery("");
    setAskResult(null);
    setAskError("");
  }

  // ===== ፋይል መምረጥ =====
  function handleFileChange(e) {
    const file = e.target.files?.[0] || null;
    setUploadError("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setSelectedFile(null);
      setUploadError("Only PDF files are allowed.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setUploadError("PDF must be 10MB or smaller.");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
  }

  // ===== መጫን =====
  async function handleUpload() {
    if (!selectedFile || isUploading) return;

    setUploadError("");
    setIsUploading(true);
    try {
      const doc = await ragService.uploadPdf(selectedFile);
      await loadDocuments({ silent: true });
      selectDocument(doc.document_id);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (doc.status === "failed") {
        setUploadError(doc.error_message || "Processing this PDF failed.");
      }
    } catch (err) {
      setUploadError(err.message || "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  }

  // ===== መሰረዝ =====
  async function handleDelete(doc) {
    const ok = window.confirm(
      `Delete "${doc.title}"? This also removes its searchable content.`,
    );
    if (!ok) return;

    try {
      await ragService.deleteDocument(doc.document_id);
      setDocuments((prev) =>
        prev.filter((d) => d.document_id !== doc.document_id),
      );
      if (activeId === doc.document_id) setActiveId(null);
    } catch (err) {
      setListError(err.message || "Could not delete the document.");
    }
  }

  // ===== Search =====
  async function handleSearch(e) {
    e.preventDefault();
    const query = searchQuery.trim();
    setSearchError("");

    if (query.length < QUERY_MIN) {
      setSearchError(`Search must be at least ${QUERY_MIN} characters.`);
      return;
    }

    setSearchLoading(true);
    setSearchResults(null);
    try {
      const data = await ragService.searchInDocument(activeId, query);
      setSearchResults(data.results);
    } catch (err) {
      setSearchError(err.message || "Search failed.");
    } finally {
      setSearchLoading(false);
    }
  }

  // ===== Ask AI =====
  async function handleAsk(e) {
    e.preventDefault();
    const query = askQuery.trim();
    setAskError("");

    if (query.length < QUERY_MIN) {
      setAskError(`Question must be at least ${QUERY_MIN} characters.`);
      return;
    }

    setAskLoading(true);
    setAskResult(null);
    try {
      const result = await ragService.queryDocument(activeId, query);
      setAskResult(result);
    } catch (err) {
      setAskError(err.message || "Could not get an answer.");
    } finally {
      setAskLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      {/* ===== Intro ካርድ ===== */}
      <section className={styles.intro}>
        <div className={styles.eyebrow}>KNOWLEDGE BASE</div>
        <h1 className={styles.title}>Private PDF library</h1>
        <p className={styles.lead}>
          Upload study or reference PDFs to your own workspace. Each file is
          indexed for semantic search and optional AI answers that cite passages
          from that document only. File size limits apply on the server; other
          users never see your uploads.
        </p>
      </section>

      {listError && <div className={styles.errorBanner}>{listError}</div>}

      <div className={styles.layout}>
        {/* ===== ግራ፦ Library ===== */}
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>Library</h2>
          <p className={styles.cardSub}>
            Add PDFs here. Processing runs once per upload.
          </p>

          <div className={styles.uploadBox}>
            <p className={styles.uploadNote}>
              Accepted format: PDF. Maximum file size is enforced by the server.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              hidden
              onChange={handleFileChange}
            />

            <div className={styles.uploadActions}>
              <button
                type="button"
                className={styles.chooseBtn}
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <FileUp size={16} /> Choose file
              </button>
              <button
                type="button"
                className={styles.uploadBtn}
                disabled={!selectedFile || isUploading}
                onClick={handleUpload}
              >
                <Upload size={16} />
                {isUploading ? "Uploading..." : "Upload"}
              </button>
            </div>

            {selectedFile ? (
              <div className={styles.fileRow}>
                <FileText size={16} className={styles.fileIcon} />
                <span className={styles.fileName}>{selectedFile.name}</span>
                <span className={styles.fileSize}>
                  {formatSize(selectedFile.size)}
                </span>
              </div>
            ) : (
              <p className={styles.noFile}>No file selected.</p>
            )}
          </div>

          {uploadError && <div className={styles.errorBox}>{uploadError}</div>}

          {listLoading && <p className={styles.muted}>Loading documents...</p>}

          {!listLoading && documents.length === 0 && (
            <p className={styles.emptyText}>
              Your library is empty. Upload a PDF to index it for search and
              Q&amp;A.
            </p>
          )}

          {documents.length > 0 && (
            <ul className={styles.docList}>
              {documents.map((doc) => (
                <li
                  key={doc.document_id}
                  className={`${styles.docItem} ${
                    doc.document_id === activeId ? styles.docActive : ""
                  }`}
                >
                  <button
                    type="button"
                    className={styles.docMain}
                    onClick={() => selectDocument(doc.document_id)}
                  >
                    <span className={styles.docTitle}>{doc.title}</span>
                    <StatusBadge status={doc.status} />
                  </button>
                  <button
                    type="button"
                    className={styles.trashBtn}
                    aria-label={`Delete ${doc.title}`}
                    onClick={() => handleDelete(doc)}
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ===== ቀኝ ===== */}
        <section className={styles.card}>
          {!activeDoc && (
            <div className={styles.placeholder}>
              Choose a document from the library to open the reader, run
              semantic search over its text, and ask questions with AI-assisted
              answers grounded in that file.
            </div>
          )}

          {activeDoc && activeDoc.status !== "ready" && (
            <div className={styles.placeholder}>
              This document is not ready for preview or AI tools. Current
              status: <strong>{activeDoc.status}</strong>.
              {activeDoc.status === "failed" && activeDoc.error_message
                ? ` ${activeDoc.error_message}`
                : ""}
            </div>
          )}

          {activeDoc && activeDoc.status === "ready" && (
            <>
              {/* ----- Reader ----- */}
              <h2 className={styles.cardTitle}>Reader</h2>
              <p className={styles.cardSub}>
                Inline preview of the selected PDF.
              </p>

              <div className={styles.reader}>
                {previewLoading && (
                  <p className={styles.readerMsg}>
                    Loading document preview...
                  </p>
                )}
                {previewError && (
                  <p className={styles.readerMsg}>{previewError}</p>
                )}
                {pdfUrl && !previewLoading && (
                  <iframe
                    title={activeDoc.title}
                    src={pdfUrl}
                    className={styles.pdfFrame}
                  />
                )}
              </div>

              {/* ----- Semantic search ----- */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Semantic search</h3>
                <p className={styles.sectionSub}>
                  Finds passages by meaning (embeddings), not only exact
                  keywords.
                </p>

                <form onSubmit={handleSearch}>
                  <label className={styles.label} htmlFor="rag-search">
                    Search query
                  </label>
                  <input
                    id="rag-search"
                    type="text"
                    className={styles.input}
                    placeholder="Describe the topic or phrase you are looking for"
                    value={searchQuery}
                    disabled={searchLoading}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={searchLoading}
                  >
                    <Sparkles size={15} />
                    {searchLoading ? "Searching..." : "Search"}
                  </button>
                </form>

                {searchError && (
                  <div className={styles.errorBox}>{searchError}</div>
                )}

                {searchResults && searchResults.length === 0 && (
                  <p className={styles.muted}>
                    No matching sections found. Try different words.
                  </p>
                )}

                {searchResults && searchResults.length > 0 && (
                  <ul className={styles.resultList}>
                    {searchResults.map((item) => (
                      <li key={item.chunkId} className={styles.result}>
                        <div className={styles.resultTop}>
                          <span className={styles.resultMeta}>
                            Section {item.chunkIndex + 1}
                            {formatPages(item) ? ` · ${formatPages(item)}` : ""}
                          </span>
                          <span className={styles.score}>
                            {Math.round(item.score * 100)}% match
                          </span>
                        </div>
                        <p className={styles.excerpt}>{item.excerpt}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* ----- Ask with AI ----- */}
              <div className={styles.section}>
                <h3 className={styles.sectionTitle}>Ask with AI</h3>
                <p className={styles.sectionSub}>
                  Answers use only retrieved excerpts from this PDF, with
                  citations where possible. When the document includes code, the
                  reply may show it in formatted blocks you can copy.
                </p>

                <form onSubmit={handleAsk}>
                  <label className={styles.label} htmlFor="rag-ask">
                    Question
                  </label>
                  <textarea
                    id="rag-ask"
                    className={styles.textarea}
                    placeholder="Ask a clear question in plain language. If the document does not cover it, the model should say so."
                    value={askQuery}
                    disabled={askLoading}
                    onChange={(e) => setAskQuery(e.target.value)}
                  />
                  <button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={askLoading}
                  >
                    <Sparkles size={15} />
                    {askLoading ? "Asking..." : "Ask"}
                  </button>
                </form>

                {askError && <div className={styles.errorBox}>{askError}</div>}

                {askResult && (
                  <div className={styles.answerCard}>
                    <RagAnswerBody
                      answer={askResult.answer}
                      citations={askResult.citations}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
