import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { questionService } from "../../services/question/question.service.js";
import QuestionCard from "../../components/QuestionCard/QuestionCard";
import styles from "./MyQuestions.module.css";

export default function MyQuestions() {
  const { user } = useAuth();

  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // የራሴን ጥያቄዎች ብቻ አምጣ (GET /api/questions?mine=true)
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError("");
      try {
        const result = await questionService.getQuestions({ mine: true });
        if (!cancelled) setQuestions(result.questions);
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
  }, [reloadKey]);

  return (
    <div className={styles.page}>
      {/* ===== ራስጌ ===== */}
      <section className={styles.header}>
        <div>
          <div className={styles.eyebrow}>YOUR WORKSPACE</div>
          <h1 className={styles.title}>Your topics</h1>
          <p className={styles.desc}>
            Only questions you created. Open one to read answers or add
            follow-ups. Rows use the same left accent as your threads on Home.
          </p>
        </div>
        <Link to="/questions/new" className={styles.newBtn}>
          <Plus size={16} /> New question
        </Link>
      </section>

      {/* ===== ዝርዝር ===== */}
      <section className={styles.listCard}>
        {isLoading && (
          <div>
            {[1, 2, 3].map((n) => (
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

        {!isLoading && !error && questions.length === 0 && (
          <div className={styles.emptyWrap}>
            <div className={styles.emptyBox}>
              You have not asked any questions yet. Use New Question in the
              sidebar to start.
            </div>
          </div>
        )}

        {!isLoading && !error && questions.length > 0 && (
          <ul className={styles.list}>
            {questions.map((q) => (
              <li key={q.id}>
                <QuestionCard question={q} currentUserId={user?.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
