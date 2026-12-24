import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bold,
  Italic,
  Code,
  Link as LinkIcon,
  Sparkles,
  Send,
  CheckCircle2,
  Lightbulb,
  Loader2,
  X,
} from "lucide-react";
import { questionService } from "../../services/question/question.service.js";
import styles from "./PostQuestion.module.css";

const TITLE_MIN = 5;
const TITLE_MAX = 255;
const CONTENT_MIN = 10;

export default function PostQuestion() {
  const navigate = useNavigate();
  const contentRef = useRef(null);
  const redirectTimer = useRef(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [touched, setTouched] = useState({ title: false, content: false });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  // AI Draft Coach
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachTips, setCoachTips] = useState([]);
  const [coachError, setCoachError] = useState("");

  // ከገጹ ሲወጣ ጊዜ ቆጣሪውን አጽዳ
  useEffect(() => {
    return () => clearTimeout(redirectTimer.current);
  }, []);

  // ===== Validation =====
  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();

  let titleError = "";
  if (trimmedTitle.length < TITLE_MIN) {
    titleError = `Question title must be at least ${TITLE_MIN} characters`;
  } else if (trimmedTitle.length > TITLE_MAX) {
    titleError = `Question title must be at most ${TITLE_MAX} characters`;
  }

  const contentError =
    trimmedContent.length < CONTENT_MIN
      ? `Question content must be at least ${CONTENT_MIN} characters`
      : "";

  const showTitleError = (touched.title || submitted) && titleError;
  const showContentError = (touched.content || submitted) && contentError;

  // ===== Markdown toolbar =====
  // የተመረጠውን ጽሑፍ በምልክቶች ይከብባል (ምሳሌ፦ **ጽሑፍ**)
  function applyFormat(before, after, placeholder) {
    const el = contentRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next =
      content.slice(0, start) + before + selected + after + content.slice(end);

    setContent(next);

    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  }

  // ===== AI Draft Coach =====
  async function handleCoach() {
    setCoachError("");

    if (trimmedContent.length < CONTENT_MIN) {
      setTouched((t) => ({ ...t, content: true }));
      setCoachTips([]);
      setCoachError(
        `Write at least ${CONTENT_MIN} characters in the details first, then ask for suggestions.`,
      );
      return;
    }

    setCoachLoading(true);
    setCoachTips([]);
    try {
      const tips = await questionService.getDraftCoachTips({
        title: trimmedTitle,
        content: trimmedContent,
      });
      setCoachTips(tips);
    } catch (err) {
      setCoachError(err.message);
    } finally {
      setCoachLoading(false);
    }
  }

  function closeCoach() {
    setCoachTips([]);
    setCoachError("");
  }

  // ===== Submit =====
  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setServerError("");

    if (titleError || contentError) return;

    setIsSubmitting(true);
    try {
      await questionService.createQuestion({
        title: trimmedTitle,
        content: trimmedContent,
      });
      setSuccess(true);
      redirectTimer.current = setTimeout(() => navigate("/dashboard"), 1200);
    } catch (err) {
      setServerError(err.message);
      setIsSubmitting(false);
    }
  }

  const hasCoachResult = coachTips.length > 0 || coachError;

  return (
    <div className={styles.page}>
      {/* ===== ራስጌ ===== */}
      <div className={styles.eyebrow}>ASK THE COHORT</div>
      <h1 className={styles.title}>Publish to the forum</h1>
      <p className={styles.lead}>
        Public threads help the whole cohort. Write as if a classmate will debug
        your issue tomorrow. They only know what you put on the page.
      </p>

      {/* ===== መመሪያ ካርድ ===== */}
      <section className={styles.guide}>
        <h2>Write questions people can answer in one pass</h2>
        <p>
          Mentors volunteer their time. Give them runnable context, expected vs
          actual behavior, and a tight scope so they can reproduce the issue
          without guessing your setup.
        </p>

        <h3>Checklist before you post</h3>
        <ul>
          <li>
            <strong>Title as a headline</strong> that states the symptom and
            tech stack (e.g., “React 19: state resets after navigation”).
          </li>
          <li>
            <strong>Repro steps</strong> numbered, with environment (OS,
            browser, Node version) when it matters.
          </li>
          <li>
            <strong>Minimal code</strong> in fenced markdown blocks; trim
            unrelated lines so readers scan faster.
          </li>
          <li>
            <strong>Exact errors</strong> copied verbatim, including stack trace
            snippets when debugging backend routes.
          </li>
        </ul>

        <h3>Validation rules (enforced by the form)</h3>
        <ul>
          <li>
            <strong>Title length:</strong> Must be between 5 and 255 characters.
          </li>
          <li>
            <strong>Body length:</strong> Must contain a minimum of 10
            characters detailing your problem.
          </li>
          <li>
            <strong>Single topic:</strong> Split unrelated bugs into separate
            threads so search and embeddings stay precise.
          </li>
        </ul>
      </section>

      {/* ===== ፎርም ===== */}
      <form className={styles.formCard} onSubmit={handleSubmit} noValidate>
        {serverError && <div className={styles.errorBanner}>{serverError}</div>}
        {success && (
          <div className={styles.successBanner}>
            <CheckCircle2 size={16} /> Question posted! Taking you back to the
            feed…
          </div>
        )}

        {/* Title */}
        <label className={styles.label} htmlFor="title">
          Title
        </label>
        <p className={styles.hint}>
          Be specific and imagine you're asking a question to another person.
        </p>
        <input
          id="title"
          type="text"
          className={`${styles.input} ${showTitleError ? styles.invalid : ""}`}
          placeholder="e.g. How do I handle state management using Context API in React?"
          value={title}
          maxLength={300}
          disabled={isSubmitting}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, title: true }))}
        />
        {showTitleError && <p className={styles.fieldError}>{titleError}</p>}

        {/* Content */}
        <label
          className={`${styles.label} ${styles.labelSpaced}`}
          htmlFor="content"
        >
          What are the details of your problem?
        </label>
        <p className={styles.hint}>
          Introduce the problem and expand on what you put in the title. Minimum
          10 characters.
        </p>

        <div
          className={`${styles.editor} ${showContentError ? styles.invalid : ""}`}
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
            <span className={styles.count}>{content.length} characters</span>
          </div>

          <textarea
            id="content"
            ref={contentRef}
            className={styles.textarea}
            placeholder="Include all the information someone would need to answer your question... You can use Markdown to format your code!"
            value={content}
            disabled={isSubmitting}
            onChange={(e) => setContent(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, content: true }))}
          />
        </div>
        {showContentError && (
          <p className={styles.fieldError}>{contentError}</p>
        )}

        {/* AI Draft Coach */}
        <div className={styles.aiRow}>
          <button
            type="button"
            className={styles.aiBtn}
            disabled={coachLoading || isSubmitting || success}
            onClick={handleCoach}
          >
            {coachLoading ? (
              <>
                <Loader2 size={14} className={styles.spin} /> Thinking…
              </>
            ) : (
              <>
                <Sparkles size={14} /> AI suggestions
              </>
            )}
          </button>
          <span className={styles.aiNote}>
            Suggestions only. You still choose what to post.
          </span>
        </div>

        {hasCoachResult && (
          <div
            className={`${styles.coachCard} ${coachError ? styles.coachCardError : ""}`}
            role="status"
          >
            <div className={styles.coachHeader}>
              <span className={styles.coachTitle}>
                <Lightbulb size={15} />
                {coachError
                  ? "Could not get suggestions"
                  : "Ways to improve your draft"}
              </span>
              <button
                type="button"
                className={styles.coachClose}
                onClick={closeCoach}
                title="Dismiss"
              >
                <X size={15} />
              </button>
            </div>

            {coachError ? (
              <p className={styles.coachErrorText}>{coachError}</p>
            ) : (
              <ul className={styles.coachList}>
                {coachTips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Actions */}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancelBtn}
            disabled={isSubmitting}
            onClick={() => navigate("/dashboard")}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={styles.postBtn}
            disabled={isSubmitting || success}
          >
            {isSubmitting ? "Posting…" : "Post Question"}
            {!isSubmitting && <Send size={14} />}
          </button>
        </div>
      </form>
    </div>
  );
}
