import { Link } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import { timeAgo } from "../../utils/timeAgo.js";
import styles from "./QuestionCard.module.css";

const AVATAR_COLORS = [
  "#99f6e4",
  "#bef264",
  "#fde68a",
  "#fecaca",
  "#c7d2fe",
  "#fbcfe8",
];

//  markdown 
function preview(text) {
  return text
    .replace(/[#*`>_]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

//  (Dashboard and My Questions share)
export default function QuestionCard({ question: q, currentUserId }) {
  const isMine = q.author.id === currentUserId;
  const initials =
    `${q.author.firstName[0] ?? ""}${q.author.lastName[0] ?? ""}`.toUpperCase();
  const authorName = isMine
    ? "You"
    : `${q.author.firstName} ${q.author.lastName}`;

  return (
    <Link
      to={`/questions/${q.questionHash}`}
      className={`${styles.row} ${isMine ? styles.rowMine : ""}`}
    >
      <div
        className={styles.avatar}
        style={{
          background: AVATAR_COLORS[q.author.id % AVATAR_COLORS.length],
        }}
      >
        {initials}
      </div>

      <div className={styles.rowBody}>
        <div className={styles.rowTop}>
          <h3 className={styles.rowTitle}>{q.title}</h3>
          {isMine && <span className={styles.yoursTag}>YOURS</span>}
        </div>
        <p className={styles.rowPreview}>{preview(q.content)}</p>
        <div className={styles.rowMeta}>
          <span className={styles.metaItem}>
            <MessageSquare size={12} />
            {q.answerCount} {q.answerCount === 1 ? "reply" : "replies"}
          </span>
          <span>
            {timeAgo(q.createdAt)} by {authorName}
          </span>
        </div>
      </div>
    </Link>
  );
}
