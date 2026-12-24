import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  MessageSquare,
  BookOpen,
  Search,
  LogOut,
  Plus,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import styles from "./Layout.module.css";


const PAGE_TITLES = {
  "/dashboard": {
    title: "Home",
    subtitle:
      "Browse the feed, search by keyword, or run AI similarity search.",
  },
  "/my-questions": {
    title: "Your Topics",
    subtitle: "Threads you started.",
  },
  "/questions/new": {
    title: "Ask a question",
    subtitle:
      "A clear title and reproducible steps get faster, more accurate answers.",
  },
  "/knowledge-base": {
    title: "Knowledge base",
    subtitle:
      "Private PDF library: reader, semantic search, and AI answers with citations per document.",
  },
};

function getPageInfo(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  if (pathname.startsWith("/questions/")) {
    return {
      title: "Question",
      subtitle: "Read the thread and add your answer.",
    };
  }
  return { title: "Evangadi Forum", subtitle: "" };
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchText, setSearchText] = useState("");

  const page = getPageInfo(location.pathname);
  const initials =
    `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase();
  const fullName = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/dashboard?search=${encodeURIComponent(q)}` : "/dashboard");
  };

  const navClass = ({ isActive }) =>
    `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`;

  return (
    <div className={styles.shell}>
      {/* ===== Sidebar ===== */}
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>
            <MessageSquare size={18} />
          </div>
          <div>
            <div className={styles.brandName}>Evangadi Forum</div>
            <div className={styles.brandTag}>
              Learn together. Ask with context.
            </div>
          </div>
        </div>

        <div className={styles.navLabel}>NAVIGATE</div>
        <nav className={styles.nav}>
          <NavLink to="/dashboard" className={navClass}>
            <LayoutGrid size={16} /> Home
          </NavLink>
          <NavLink to="/my-questions" className={navClass}>
            <MessageSquare size={16} /> Your Topics
          </NavLink>
          <NavLink to="/knowledge-base" className={navClass}>
            <BookOpen size={16} /> Knowledge Base
          </NavLink>
        </nav>

        <div className={styles.sidebarBottom}>
          <button
            type="button"
            className={styles.newQuestionBtn}
            onClick={() => navigate("/questions/new")}
          >
            <Plus size={16} /> New Question
          </button>

          <div className={styles.userCard}>
            <div className={styles.avatar}>{initials}</div>
            <div>
              <div className={styles.userName}>{fullName}</div>
              <div className={styles.userRole}>Learner</div>
            </div>
          </div>

          <button type="button" className={styles.logoutLink} onClick={logout}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* ===== Main column ===== */}
      <div className={styles.mainColumn}>
        <header className={styles.topbar}>
          <div className={styles.pageInfo}>
            <div className={styles.pageTitle}>{page.title}</div>
            <div className={styles.pageSubtitle}>{page.subtitle}</div>
          </div>

          <form className={styles.searchBox} onSubmit={handleSearch}>
            <Search size={15} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search questions by keyword…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </form>

          <div className={styles.topbarUser}>
            <span className={styles.topbarName}>{fullName}</span>
            <div className={styles.avatarSmall}>{initials}</div>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={logout}
              aria-label="Logout"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>

        <footer className={styles.footer}>
          <div>
            <div className={styles.footerTitle}>Evangadi Forum</div>
            <div className={styles.footerText}>
              A practice space for technical Q&amp;A, peer feedback, and
              AI-assisted search, built for Evangadi learners and mentors.
            </div>
            <div className={styles.footerCopy}>
              © 2026 Evangadi Forum. For educational use.
            </div>
          </div>
          <div className={styles.footerLinks}>
            <span>About</span>
            <span>Privacy</span>
            <span>Terms</span>
            <span>Contact</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
