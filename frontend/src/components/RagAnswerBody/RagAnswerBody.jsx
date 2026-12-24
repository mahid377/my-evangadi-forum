import ReactMarkdown from "react-markdown";
import styles from "./RagAnswerBody.module.css";

function formatPages(citation) {
  if (citation.pageStart == null) return "";
  return citation.pageStart === citation.pageEnd
    ? `page ${citation.pageStart}`
    : `pages ${citation.pageStart}–${citation.pageEnd}`;
}

// የ AI መልስን (markdown) እና ምንጮቹን (citations) ያሳያል
export default function RagAnswerBody({ answer, citations = [] }) {
  // [1] የሚሉ ጥቅሶችን ወፍራም ያደርጋል ([text](url) አገናኞችን አይነካም)
  const marked = answer.replace(/\[(\d+)\](?!\()/g, "**[$1]**");

  return (
    <div className={styles.wrap}>
      <div className={styles.markdown}>
        <ReactMarkdown>{marked}</ReactMarkdown>
      </div>

      {citations.length > 0 && (
        <div className={styles.sources}>
          <div className={styles.sourcesTitle}>Sources</div>
          <ul className={styles.sourcesList}>
            {citations.map((citation) => {
              const pages = formatPages(citation);
              return (
                <li key={citation.ref}>
                  <span className={styles.ref}>[{citation.ref}]</span>
                  Section {citation.chunkIndex + 1}
                  {pages ? ` · ${pages}` : ""}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
