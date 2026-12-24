import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FilePlus, Library, BookOpen, X, Sparkles, Search } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service.js";
import QuestionCard from "../../components/QuestionCard/QuestionCard";
import styles from "./Dashboard.module.css";

const SEMANTIC_MIN_CHARS = 5;
const SEMANTIC_LIMIT = 20;
const SEMANTIC_THRESHOLD = 0.6;

export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("search") || "";
  const mode = searchParams.get("mode") === "semantic" ? "semantic" : "keyword";
  const isSemantic = Boolean(search) && mode === "semantic";

  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // ገጹ ሲከፈት፣ ፍለጋው ወይም ሁነታው ሲቀየር ጥያቄዎችን አምጣ
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError("");
      setNotice("");
      try {
        if (isSemantic) {
          const query = search.trim();

          // backend ቢያንስ 5 ፊደል ይፈልጋል
          if (query.length < SEMANTIC_MIN_CHARS) {
            if (!cancelled) {
              setQuestions([]);
              setNotice(
                `AI search needs at least ${SEMANTIC_MIN_CHARS} characters. Describe your problem in a few words.`,
              );
            }
            return;
          }

          const result = await questionService.searchQuestionsSemantic({
            query,
            k: SEMANTIC_LIMIT,
            threshold: SEMANTIC_THRESHOLD,
          });
          if (!cancelled) setQuestions(result.questions);
        } else {
          const result = await questionService.getQuestions({ search });
          if (!cancelled) setQuestions(result.questions);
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
  }, [search, isSemantic, reloadKey]);

  // Keyword ↔ AI semantic ይቀያይራል (ፍለጋውን ይጠብቃል)
  function changeMode(nextMode) {
    const next = new URLSearchParams(searchParams);
    if (nextMode === "semantic") {
      next.set("mode", "semantic");
    } else {
      next.delete("mode");
    }
    setSearchParams(next);
  }

  // አኃዞች
  const totalReplies = questions.reduce((sum, q) => sum + q.answerCount, 0);
  const unanswered = questions.filter((q) => q.answerCount === 0).length;
  const yours = questions.filter((q) => q.author.id === user?.id).length;

  return (
    <div className={styles.page}>
      {/* ===== Hero ===== */}
      <section className={styles.hero}>
        <div className={styles.eyebrow}>FORUM HOME</div>
        <h1 className={styles.heroTitle}>
          Good to see you, {user?.firstName}.
        </h1>
        <p className={styles.heroText}>
          Start a topic, revisit your own threads, or skim the live feed. Search
          above works from any page once you are back on Home.
        </p>

        <div className={styles.quickGrid}>
          <Link to="/questions/new" className={styles.quickCard}>
            <span className={styles.quickIcon}>
              <FilePlus size={18} />
            </span>
            <span>
              <span className={styles.quickTitle}>New question</span>
              <span className={styles.quickText}>
                Share context, errors, and what you already tried
              </span>
            </span>
          </Link>
          <Link to="/my-questions" className={styles.quickCard}>
            <span className={styles.quickIcon}>
              <Library size={18} />
            </span>
            <span>
              <span className={styles.quickTitle}>Your topics</span>
              <span className={styles.quickText}>
                Filtered list of threads you authored
              </span>
            </span>
          </Link>
          <Link to="/knowledge-base" className={styles.quickCard}>
            <span className={styles.quickIcon}>
              <BookOpen size={18} />
            </span>
            <span>
              <span className={styles.quickTitle}>Knowledge base</span>
              <span className={styles.quickText}>
                Course library, uploads, and retrieval-backed context for
                threads
              </span>
            </span>
          </Link>
        </div>

        <div className={styles.statsNote}>
          Figures below describe the newest threads in this feed (up to 100 from
          the API).
        </div>
        <div className={styles.statsGrid}>
          <div className={styles.stat}>
            <div className={styles.statLabel}>Questions</div>
            <div className={styles.statValue}>
              {isLoading ? "–" : questions.length}
            </div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statLabel}>Replies</div>
            <div className={styles.statValue}>
              {isLoading ? "–" : totalReplies}
            </div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statLabel}>Unanswered</div>
            <div className={styles.statValue}>
              {isLoading ? "–" : unanswered}
            </div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statLabel}>Yours</div>
            <div className={styles.statValue}>{isLoading ? "–" : yours}</div>
          </div>
        </div>
      </section>

      {/* ===== Discussion feed ===== */}
      <section className={styles.feed}>
        <div className={styles.feedHeader}>
          <div>
            <h2 className={styles.feedTitle}>Discussion feed</h2>
            <p className={styles.feedSub}>
              Your threads use a slim left accent in this list.
            </p>
          </div>

          {search ? (
            <button
              type="button"
              className={styles.searchChip}
              onClick={() => setSearchParams({})}
            >
              Search: “{search}” <X size={12} />
            </button>
          ) : (
            <span className={styles.badge}>NEWEST THREADS</span>
          )}
        </div>

        {/* ===== Search mode ===== */}
        {search && (
          <div className={styles.modeBar}>
            <span className={styles.modeLabel}>Search mode</span>
            <div className={styles.modeSwitch}>
              <button
                type="button"
                className={`${styles.modeBtn} ${
                  mode === "keyword" ? styles.modeBtnActive : ""
                }`}
                onClick={() => changeMode("keyword")}
              >
                <Search size={13} /> Keyword
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${
                  mode === "semantic" ? styles.modeBtnActive : ""
                }`}
                onClick={() => changeMode("semantic")}
              >
                <Sparkles size={13} /> AI semantic
              </button>
            </div>
            <span className={styles.modeHint}>
              {mode === "semantic"
                ? "Finds questions with a similar meaning, even if the words differ."
                : "Finds questions that contain your exact words."}
            </span>
          </div>
        )}

        {notice && <div className={styles.notice}>{notice}</div>}

        {isLoading && (
          <div>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className={styles.skeletonRow}>
                <div className={styles.skeletonAvatar} />
                <div className={styles.skeletonLines}>
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "45%" }}
                  />
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "85%" }}
                  />
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "25%" }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && error && (
          <div className={styles.errorBox}>
            <p>{error}</p>
            <button
              type="button"
              className={styles.retryBtn}
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {!isLoading && !error && !notice && questions.length === 0 && (
          <div className={styles.emptyBox}>
            <h3>No questions found</h3>
            <p>
              {isSemantic
                ? "No similar questions found. Try describing your problem in a full sentence."
                : search
                  ? "Nothing matches your search. Try different words, or switch to AI semantic."
                  : "Be the first to start a conversation."}
            </p>
            <Link to="/questions/new" className={styles.primaryBtn}>
              Ask a question
            </Link>
          </div>
        )}

        {!isLoading && !error && questions.length > 0 && (
          <ul className={styles.list}>
            {questions.map((q) => (
              <li key={q.id} className={styles.resultItem}>
                <QuestionCard question={q} currentUserId={user?.id} />
                {isSemantic && typeof q.score === "number" && (
                  <span className={styles.matchBadge}>
                    <Sparkles size={11} /> {Math.round(q.score * 100)}% match
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
