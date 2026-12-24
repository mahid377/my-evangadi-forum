import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  Share2,
  MessageSquare,
  Bold,
  Italic,
  Code,
  Link as LinkIcon,
  Sparkles,
  CheckCircle2,
  Info,
  X,
  Loader2,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service.js";
import styles from "./QuestionDetail.module.css";

const ANSWER_MIN = 20;
const RELATED_LIMIT = 5;
const RELATED_THRESHOLD = 0.6;

const AVATAR_COLORS = [
  "#99f6e4",
  "#bef264",
  "#fde68a",
  "#fecaca",
  "#c7d2fe",
  "#fbcfe8",
];

// AI Answer Fit ደረጃዎች
const FIT_LEVELS = {
  strong: { label: "Strong fit", className: "fitStrong", Icon: CheckCircle2 },
  partial: { label: "Partial fit", className: "fitPartial", Icon: Info },
  weak: { label: "Weak fit", className: "fitWeak", Icon: X },
};

function Avatar({ author, size = 40 }) {
  const initials =
    `${author.firstName?.[0] ?? ""}${author.lastName?.[0] ?? ""}`.toUpperCase();
  return (
    <div
      className={styles.avatar}
      style={{
        width: size,
        height: size,
        background: AVATAR_COLORS[author.id % AVATAR_COLORS.length],
      }}
    >
      {initials}
    </div>
  );
}

function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString();
}

export default function QuestionDetail() {
  const { questionHash } = useParams();
  const { user } = useAuth();
  const answerRef = useRef(null);

  // ጥያቄ እና መልሶች
  const [question, setQuestion] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // የመልስ ፎርም
  const [answerText, setAnswerText] = useState("");
  const [answerTouched, setAnswerTouched] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const [postSuccess, setPostSuccess] = useState(false);

  // AI Answer Fit
  const [fitLoading, setFitLoading] = useState(false);
  const [fitResult, setFitResult] = useState(null);
  const [fitError, setFitError] = useState("");

  // ተመሳሳይ ጥያቄዎች
  const [related, setRelated] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(true);

  const [copied, setCopied] = useState(false);

  // ገጹ ሲከፈት (ወይም hash ሲቀየር) ጥያቄውን አምጣ
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError("");
      setAnswerText("");
      setAnswerTouched(false);
      setPostError("");
      setPostSuccess(false);
      setFitResult(null);
      setFitError("");
      try {
        const result = await questionService.getQuestion(questionHash);
        if (!cancelled) {
          setQuestion(result.question);
          setAnswers(result.answers);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [questionHash, reloadKey]);

  // ተመሳሳይ ጥያቄዎችን አምጣ (ገጹን አያዘገይም፣ ቢወድቅ ዝም ብሎ ባዶ ያሳያል)
  useEffect(() => {
    let cancelled = false;

    setRelated([]);
    setRelatedLoading(true);

    questionService
      .getSimilarQuestions(questionHash, {
        k: RELATED_LIMIT,
        threshold: RELATED_THRESHOLD,
      })
      .then((result) => {
        if (!cancelled) setRelated(result.questions);
      })
      .catch(() => {
        if (!cancelled) setRelated([]);
      })
      .finally(() => {
        if (!cancelled) setRelatedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [questionHash]);

  // ===== Validation =====
  const trimmedAnswer = answerText.trim();
  const answerError =
    trimmedAnswer.length < ANSWER_MIN
      ? `Answer must be at least ${ANSWER_MIN} characters`
      : "";
  const showAnswerError = answerTouched && answerError;

  // መልሱ ሲቀየር ያረጀውን የ AI ውጤት አጥፋ
  function handleAnswerChange(value) {
    setAnswerText(value);
    setFitResult(null);
    setFitError("");
  }

  // ===== Markdown toolbar =====
  function applyFormat(before, after, placeholder) {
    const el = answerRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = answerText.slice(start, end) || placeholder;
    const next =
      answerText.slice(0, start) +
      before +
      selected +
      after +
      answerText.slice(end);

    handleAnswerChange(next);

    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  }

  // ===== AI Answer Fit =====
  async function handleCheckFit() {
    setFitError("");

    if (answerError) {
      setAnswerTouched(true);
      setFitResult(null);
      return;
    }

    setFitLoading(true);
    setFitResult(null);
    try {
      const result = await questionService.assessAnswerFit(
        questionHash,
        trimmedAnswer,
      );
      setFitResult(result);
    } catch (err) {
      setFitError(err.message);
    } finally {
      setFitLoading(false);
    }
  }

  function closeFit() {
    setFitResult(null);
    setFitError("");
  }

  // ===== መልስ መላክ =====
  async function handlePostAnswer(e) {
    e.preventDefault();
    setAnswerTouched(true);
    setPostError("");
    setPostSuccess(false);

    if (answerError) return;

    setIsPosting(true);
    try {
      const created = await questionService.createAnswer({
        questionId: question.id,
        content: trimmedAnswer,
      });
      // አዲሱን መልስ ወደ ዝርዝሩ ጨምር (ገጹን ሳናድስ)
      setAnswers((prev) => [...prev, created]);
      setAnswerText("");
      setAnswerTouched(false);
      setFitResult(null);
      setFitError("");
      setPostSuccess(true);
    } catch (err) {
      setPostError(err.message);
    } finally {
      setIsPosting(false);
    }
  }

  // ===== Share =====
  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard ካልተፈቀደ ዝም በል
    }
  }

  // ===== Loading =====
  if (isLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.skeletonCard}>
          <div className={styles.skeletonLine} style={{ width: "30%" }} />
          <div
            className={styles.skeletonLine}
            style={{ width: "70%", height: 22 }}
          />
          <div className={styles.skeletonLine} style={{ width: "95%" }} />
          <div className={styles.skeletonLine} style={{ width: "85%" }} />
          <div className={styles.skeletonLine} style={{ width: "60%" }} />
        </div>
      </div>
    );
  }

  // ===== Error =====
  if (error || !question) {
    return (
      <div className={styles.page}>
        <Link to="/dashboard" className={styles.back}>
          <ArrowLeft size={15} /> Back to feed
        </Link>
        <div className={styles.errorBox}>
          <p>{error || "Question not found"}</p>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const isOwner = question.author.id === user?.id;
  const answerLabel = `${answers.length} ${answers.length === 1 ? "Answer" : "Answers"}`;
  const fit = fitResult
    ? FIT_LEVELS[fitResult.level] || FIT_LEVELS.partial
    : null;

  return (
    <div className={styles.page}>
      <Link to="/dashboard" className={styles.back}>
        <ArrowLeft size={15} /> Back to feed
      </Link>

      {/* ===== ጥያቄ ===== */}
      <article className={styles.card}>
        <div className={styles.authorRow}>
          <Avatar author={question.author} />
          <div>
            <div className={styles.authorName}>
              {question.author.firstName} {question.author.lastName}
            </div>
            <div className={styles.date}>
              Posted {formatDate(question.createdAt)}
            </div>
          </div>
        </div>

        <h1 className={styles.questionTitle}>{question.title}</h1>

        <div className={styles.markdown}>
          <ReactMarkdown>{question.content}</ReactMarkdown>
        </div>

        <div className={styles.cardFooter}>
          <button type="button" className={styles.pill} onClick={handleShare}>
            <Share2 size={14} /> {copied ? "Link copied!" : "Share"}
          </button>
          <span className={styles.pill}>
            <MessageSquare size={14} /> {answerLabel}
          </span>
        </div>
      </article>

      {/* ===== መልሶች ===== */}
      <h2 className={styles.sectionTitle}>
        Community Answers ({answers.length})
      </h2>

      {answers.length === 0 ? (
        <div className={styles.emptyAnswers}>
          <MessageSquare size={34} strokeWidth={1.5} />
          <h3>Be the first to help!</h3>
          <p>
            This question is waiting for an expert like you. Share your
            knowledge and earn reputation points.
          </p>
        </div>
      ) : (
        <div className={styles.answerList}>
          {answers.map((a) => (
            <article key={a.id} className={styles.card}>
              <div className={styles.authorRow}>
                <Avatar author={a.author} />
                <div>
                  <div className={styles.authorName}>
                    {a.author.id === user?.id
                      ? "You"
                      : `${a.author.firstName} ${a.author.lastName}`}
                  </div>
                  <div className={styles.date}>{formatDate(a.createdAt)}</div>
                </div>
              </div>
              <div className={styles.markdown}>
                <ReactMarkdown>{a.content}</ReactMarkdown>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ===== መልስ መስጫ ===== */}
      {isOwner ? (
        <div className={styles.ownerNote}>
          You asked this question, so you can't answer it yourself. Use the
          Share button to invite others to help.
        </div>
      ) : (
        <form
          className={styles.formCard}
          onSubmit={handlePostAnswer}
          noValidate
        >
          <h2 className={styles.formTitle}>Contribute an answer</h2>

          {postError && <p className={styles.postError}>{postError}</p>}
          {postSuccess && (
            <p className={styles.postSuccess}>
              <CheckCircle2 size={15} /> Your answer was posted.
            </p>
          )}

          <div
            className={`${styles.editor} ${showAnswerError ? styles.invalid : ""}`}
          >
            <div className={styles.toolbar}>
              <div className={styles.toolbarButtons}>
                <button
                  type="button"
                  title="Bold"
                  onClick={() => applyFormat("**", "**", "bold text")}
                >
                  <Bold size={15} />
                </button>
                <button
                  type="button"
                  title="Italic"
                  onClick={() => applyFormat("*", "*", "italic text")}
                >
                  <Italic size={15} />
                </button>
                <span className={styles.divider} />
                <button
                  type="button"
                  title="Code"
                  onClick={() => applyFormat("`", "`", "code")}
                >
                  <Code size={15} />
                </button>
                <button
                  type="button"
                  title="Link"
                  onClick={() => applyFormat("[", "](https://)", "link text")}
                >
                  <LinkIcon size={15} />
                </button>
              </div>
              <span className={styles.count}>
                {answerText.length} characters
              </span>
            </div>

            <textarea
              ref={answerRef}
              className={styles.textarea}
              placeholder="Write your answer here. You can use Markdown for code blocks and formatting."
              value={answerText}
              disabled={isPosting}
              onChange={(e) => handleAnswerChange(e.target.value)}
              onBlur={() => setAnswerTouched(true)}
            />
          </div>
          {showAnswerError && (
            <p className={styles.fieldError}>{answerError}</p>
          )}

          {/* AI Answer Fit */}
          <div className={styles.aiRow}>
            <button
              type="button"
              className={styles.aiBtn}
              disabled={fitLoading || isPosting}
              onClick={handleCheckFit}
            >
              {fitLoading ? (
                <>
                  <Loader2 size={14} className={styles.spin} /> Checking…
                </>
              ) : (
                <>
                  <Sparkles size={14} /> Check draft fit
                </>
              )}
            </button>
            <span className={styles.aiNote}>
              Relevance only. Not grading correctness. You need at least 20
              characters.
            </span>
          </div>

          {(fit || fitError) && (
            <div
              className={`${styles.fitPanel} ${
                fitError ? styles.fitError : styles[fit.className]
              }`}
              role="status"
            >
              <div className={styles.fitHeader}>
                <span className={styles.fitTitle}>
                  {fitError ? (
                    "Could not check your draft"
                  ) : (
                    <>
                      <fit.Icon size={15} /> {fit.label}
                    </>
                  )}
                </span>
                <button
                  type="button"
                  className={styles.fitClose}
                  onClick={closeFit}
                  title="Dismiss"
                >
                  <X size={15} />
                </button>
              </div>
              <p className={styles.fitNote}>{fitError || fitResult.note}</p>
            </div>
          )}

          <div className={styles.actions}>
            <button
              type="submit"
              className={styles.postBtn}
              disabled={isPosting}
            >
              {isPosting ? "Posting…" : "Post Your Answer"}
            </button>
          </div>
        </form>
      )}

      {/* ===== ተመሳሳይ ጥያቄዎች ===== */}
      <section className={styles.relatedSection}>
        <h2 className={styles.sectionTitle}>Related questions</h2>

        {relatedLoading ? (
          <p className={styles.relatedEmpty}>Finding related questions…</p>
        ) : related.length === 0 ? (
          <p className={styles.relatedEmpty}>
            No closely related questions yet.
          </p>
        ) : (
          <ul className={styles.relatedList}>
            {related.map((q) => (
              <li key={q.id}>
                <Link
                  to={`/questions/${q.questionHash}`}
                  className={styles.relatedItem}
                >
                  <div>
                    <div className={styles.relatedTitle}>{q.title}</div>
                    <div className={styles.relatedMeta}>
                      {q.answerCount}{" "}
                      {q.answerCount === 1 ? "reply" : "replies"} · by{" "}
                      {q.author.firstName} {q.author.lastName}
                    </div>
                  </div>
                  <span className={styles.matchBadge}>
                    {Math.round(q.score * 100)}% match
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
