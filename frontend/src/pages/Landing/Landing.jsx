import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  MessageSquare,
  Sparkles,
  Search,
  PenSquare,
  Library,
  ArrowRight,
  CheckCircle2,
  Layers,
  FileText,
  Database,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import styles from "./Landing.module.css";

// ጽሑፎቹ እዚህ ተሰብስበዋል፤ ከታች JSX ውስጥ .map() ተጠቅመን እንደግማቸዋለን
const glanceItems = [
  "Markdown threads and replies",
  "Semantic search on question embeddings",
  "Optional AI draft tips when you ask or answer",
  "Course RAG: upload or sync course materials, retrieve the best chunks for each question, and answer with citations, not generic web text.",
];

const ragSteps = [
  {
    icon: FileText,
    title: "Ingest & chunk",
    text: "Upload or connect course files; split them into overlapping chunks and store embeddings the same way we already embed questions, so retrieval stays fast and auditable.",
  },
  {
    icon: Database,
    title: "Retrieve at question time",
    text: "When you open Ask or run a search, the app pulls the top-matching chunks from the cohort corpus (with scores), not just other threads. That is ideal for “what does the syllabus say about…” style questions.",
  },
  {
    icon: Sparkles,
    title: "Grounded responses",
    text: "Downstream prompts quote or summarize only from retrieved spans, with room for instructors to review sources. The UI makes it obvious when an answer drew on RAG versus peer replies alone.",
  },
];

const features = [
  {
    icon: Search,
    title: "Find related work",
    text: "Keyword filters for exact matches, plus similarity search when you are still shaping the right vocabulary.",
  },
  {
    icon: MessageSquare,
    title: "Readable threads",
    text: "Questions and answers stay structured so the group can reuse explanations before exams and interviews.",
  },
  {
    icon: Sparkles,
    title: "Lightweight AI help",
    text: "Suggestions on your question draft and a quick relevance check on answer drafts. Always your choice to apply or post.",
  },
  {
    icon: Layers,
    title: "RAG over your course library",
    text: "Instructors and cohorts add PDFs, syllabi, and notes into a controlled corpus. When you ask, the system retrieves the most relevant passages and attaches them to the prompt, so explanations stay tied to your class materials, not the open web.",
  },
];

const steps = [
  {
    icon: PenSquare,
    title: "Ask with context",
    text: "Title, environment, errors, and what you tried, so peers reproduce before they teach.",
  },
  {
    icon: MessageSquare,
    title: "Get answers",
    text: "Replies live in one thread with markdown and code blocks, visible to everyone in the cohort.",
  },
  {
    icon: Search,
    title: "Search two ways",
    text: "Classic text search on the feed, or semantic search when you want “questions like this one.”",
  },
  {
    icon: Library,
    title: "Own your trail",
    text: "Your topics list keeps authorship clear. The Knowledge base hosts uploads and RAG retrieval so answers can cite your materials.",
  },
];

// ካርዶች ሲታዩ ለስላሳ ብቅ እንዲሉ (scroll animation)
const reveal = (index = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.4, delay: index * 0.08 },
});

export default function Landing() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const goToSignIn = () => navigate("/auth", { state: { mode: "login" } });
  const goToRegister = () => navigate("/auth", { state: { mode: "register" } });
  const goToDashboard = () => navigate("/dashboard");

  const scrollTo = (id) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className={styles.landing}>
      {/* ===== ከላይ ምናሌ ===== */}
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Evangadi Forum home"
          >
            <span className={styles.brandMark}>
              <MessageSquare size={20} />
            </span>
            <span>
              <span className={styles.brandName}>Evangadi Forum</span>
              <span className={styles.brandLine}>
                Learn together. Ask with context.
              </span>
            </span>
          </button>

          <nav className={styles.nav} aria-label="Sections">
            <button
              type="button"
              className={styles.navLink}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              Overview
            </button>
            <button
              type="button"
              className={styles.navLink}
              onClick={() => scrollTo("course-rag")}
            >
              Course RAG
            </button>
            <button
              type="button"
              className={styles.navLink}
              onClick={() => scrollTo("how-it-works")}
            >
              How it works
            </button>
          </nav>

          <div className={styles.actions}>
            {isAuthenticated ? (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={goToDashboard}
              >
                Open forum <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={goToSignIn}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={goToRegister}
                >
                  Create account
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* ===== Hero ===== */}
        <section className={styles.hero}>
          <div className={`${styles.container} ${styles.heroGrid}`}>
            <div>
              <motion.p
                className={styles.eyebrow}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Sparkles size={14} />
                Keyword search + embedding similarity
              </motion.p>
              <motion.h1
                className={styles.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                A calm place for{" "}
                <span className={styles.accent}>technical Q&A</span>
              </motion.h1>
              <motion.p
                className={styles.lead}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                Post with enough context for peers to help in one pass. Search
                the archive by phrase or by meaning, keep your threads in one
                place, and ground questions in <strong>course documents</strong>{" "}
                with retrieval-augmented generation (RAG) so answers cite the
                right syllabus, readings, and handouts.
              </motion.p>
              <motion.div
                className={styles.heroButtons}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={isAuthenticated ? goToDashboard : goToRegister}
                >
                  {isAuthenticated ? "Go to dashboard" : "Get started"}
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className={styles.btnOutline}
                  onClick={() => scrollTo("how-it-works")}
                >
                  See how it works
                </button>
              </motion.div>
            </div>

            <motion.aside
              className={styles.glance}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h2 className={styles.glanceTitle}>At a glance</h2>
              <ul className={styles.glanceList}>
                {glanceItems.map((item) => (
                  <li key={item} className={styles.glanceItem}>
                    <CheckCircle2 size={16} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.aside>
          </div>
        </section>

        {/* ===== Course RAG ===== */}
        <section
          id="course-rag"
          className={`${styles.section} ${styles.sectionAlt}`}
        >
          <div className={styles.container}>
            <p className={styles.kicker}>Retrieval-augmented generation</p>
            <h2 className={styles.h2}>How course RAG works with the forum</h2>
            <p className={styles.sectionLead}>
              Forum search already helps you find{" "}
              <strong>similar questions</strong> from peers. RAG goes further:
              it finds <strong>evidence inside your own documents</strong>{" "}
              (readings, rubrics, lab specs) and surfaces those snippets when
              you write or review an answer. That keeps AI assistance on-policy
              for Evangadi-style courses and reduces “confident but wrong”
              generic answers.
            </p>

            <div className={styles.grid3}>
              {ragSteps.map(({ icon: Icon, title, text }, i) => (
                <motion.article
                  key={title}
                  className={styles.card}
                  {...reveal(i)}
                >
                  <div className={styles.cardIcon}>
                    <Icon size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>{title}</h3>
                  <p className={styles.cardText}>{text}</p>
                </motion.article>
              ))}
            </div>

            <div className={styles.callout}>
              Live forum threads, semantic question search, draft/fit AI
              helpers, and this RAG pipeline work together: uploads and access
              control live in the Knowledge base per cohort, and RAG-backed
              context shows up in the same thread view you already use.
            </div>
          </div>
        </section>

        {/* ===== ባህሪዎች ===== */}
        <section className={`${styles.section} ${styles.sectionMuted}`}>
          <div className={styles.container}>
            <h2 className={styles.h2}>Built for cohort coursework</h2>
            <p className={styles.sectionLead}>
              Same patterns you use after sign-in, without a separate “marketing
              product.”
            </p>
            <div className={styles.grid4}>
              {features.map(({ icon: Icon, title, text }, i) => (
                <motion.article
                  key={title}
                  className={styles.card}
                  {...reveal(i)}
                >
                  <div className={styles.cardIcon}>
                    <Icon size={20} />
                  </div>
                  <h3 className={styles.cardTitle}>{title}</h3>
                  <p className={styles.cardText}>{text}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* ===== እንዴት ይሠራል ===== */}
        <section id="how-it-works" className={styles.section}>
          <div className={styles.container}>
            <h2 className={styles.h2}>How it works</h2>
            <p className={styles.sectionLead}>
              Four steps from question to searchable knowledge for the next
              person.
            </p>
            <div className={styles.grid2}>
              {steps.map(({ icon: Icon, title, text }, i) => (
                <motion.article
                  key={title}
                  className={styles.step}
                  {...reveal(i)}
                >
                  <div className={styles.stepIcon}>
                    <Icon size={18} />
                  </div>
                  <div>
                    <h3 className={styles.cardTitle}>{title}</h3>
                    <p className={styles.cardText}>{text}</p>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* ===== የመጨረሻ ጥሪ ===== */}
        <section className={`${styles.section} ${styles.sectionMuted}`}>
          <div className={styles.container}>
            <motion.div className={styles.cta} {...reveal()}>
              <h2 className={styles.h2}>Ready when you are</h2>
              <p className={styles.ctaText}>
                Create a free learner account to post, reply, and search the
                forum index.
              </p>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={isAuthenticated ? goToDashboard : goToRegister}
              >
                {isAuthenticated ? "Go to dashboard" : "Create free account"}
                <ArrowRight size={16} />
              </button>
            </motion.div>
          </div>
        </section>
      </main>

      {/* ===== Footer ===== */}
      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerInner}`}>
          <div>
            <p className={styles.footerName}>Evangadi Forum</p>
            <p className={styles.footerNote}>
              © {new Date().getFullYear()} · Learner-led Q&A
            </p>
          </div>
          <div className={styles.footerLinks}>
            <button type="button" onClick={goToSignIn}>
              Sign in
            </button>
            <span>Privacy</span>
            <span>Terms</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
