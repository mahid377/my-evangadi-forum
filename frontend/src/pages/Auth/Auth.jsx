import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  MessageSquare,
  Sparkles,
  Code,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import styles from "./Auth.module.css";

function Field({ label, id, ...inputProps }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input id={id} className={styles.input} {...inputProps} />
    </div>
  );
}

export default function Auth() {
  const { login, register, isAuthenticated } = useAuth();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const [isLogin, setIsLogin] = useState(location.state?.mode !== "register");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // አስቀድሞ የገባ ሰው (ወይም አሁን የገባ) ወደ ዳሽቦርድ ይሄዳል
  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const switchMode = () => {
    setIsLogin((value) => !value);
    setError("");
    setSuccess("");
    setShowPassword(false);
    setFormData((prev) => ({ ...prev, password: "" }));
  };

  // ወደ backend ከመላካችን በፊት ቀላል ፍተሻ (backend ህጎች ጋር ተመሳሳይ)
  const validate = () => {
    const { firstName, lastName, email, password } = formData;
    if (!email.trim() || !password) return "Please fill in all fields.";
    if (!isLogin) {
      if (firstName.trim().length < 3)
        return "First name must be at least 3 characters long.";
      if (lastName.trim().length < 3)
        return "Last name must be at least 3 characters long.";
      if (password.length < 6)
        return "Password must be at least 6 characters long.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      if (isLogin) {
        await login({
          email: formData.email.trim(),
          password: formData.password,
        });
        // ከተሳካ isAuthenticated ይሆንና ከላይ ያለው <Navigate> ያሸጋግራል
      } else {
        await register({
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          email: formData.email.trim(),
          password: formData.password,
        });
        setSuccess("Account created successfully! Redirecting to sign in…");
        setTimeout(() => {
          setIsLogin(true);
          setSuccess("");
          setFormData((prev) => ({
            ...prev,
            firstName: "",
            lastName: "",
            password: "",
          }));
        }, 1500);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const submitLabel = isLogin
    ? isLoading
      ? "Signing in…"
      : "Sign In"
    : isLoading
      ? "Creating account…"
      : "Create Account";

  return (
    <div className={styles.page}>
      {/* ግራ፦ ብራንድ ክፍል */}
      <aside className={styles.brandPanel}>
        <div className={styles.brandInner}>
          <div className={styles.logoRow}>
            <div className={styles.logoBox}>
              <MessageSquare size={22} />
            </div>
            <div>
              <h1 className={styles.brandName}>Evangadi Forum</h1>
              <p className={styles.brandTagline}>
                Learn together. Ask with context.
              </p>
            </div>
          </div>

          <p className={styles.intro}>
            Sign in to post technical questions, follow threads, and search the
            forum with both keyword and AI similarity modes, built for Evangadi
            coursework and peer review.
          </p>

          <div className={styles.featureCard}>
            <div className={styles.featureIcon}>
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className={styles.featureTitle}>Visible reasoning</h3>
              <p className={styles.featureText}>
                Threads stay readable: markdown, code blocks, and replies build
                a mini knowledge base your cohort can revisit before exams.
              </p>
            </div>
          </div>

          <div className={styles.featureCard}>
            <div className={styles.featureIcon}>
              <Code size={20} />
            </div>
            <div>
              <h3 className={styles.featureTitle}>Low-friction workflow</h3>
              <p className={styles.featureText}>
                One layout for asking, answering, and scanning search results,
                so you spend energy on the problem, not on hunting controls.
              </p>
            </div>
          </div>

          <div className={styles.communityRow}>
            <div className={styles.avatars}>
              <span className={styles.avatar} style={{ background: "#fb923c" }}>
                A
              </span>
              <span className={styles.avatar} style={{ background: "#d97706" }}>
                B
              </span>
              <span className={styles.avatar} style={{ background: "#78716c" }}>
                C
              </span>
            </div>
            <p className={styles.communityText}>
              Evangadi cohorts · weekly stand-ups · office-hour style help
            </p>
          </div>
        </div>
      </aside>

      {/* ቀኝ፦ ፎርም */}
      <main className={styles.formPanel}>
        <AnimatePresence mode="wait">
          <motion.div
            key={isLogin ? "login" : "register"}
            className={styles.card}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            <h2 className={styles.title}>
              {isLogin ? "Sign in to your account" : "Create an account"}
            </h2>
            <p className={styles.subtitle}>
              {isLogin
                ? "Enter your email address and password to continue."
                : "Complete the form below to create your account."}
            </p>

            <form onSubmit={handleSubmit} noValidate>
              {!isLogin && (
                <>
                  <Field
                    label="First Name"
                    id="firstName"
                    name="firstName"
                    type="text"
                    placeholder="First name"
                    autoComplete="given-name"
                    value={formData.firstName}
                    onChange={handleChange}
                  />
                  <Field
                    label="Last Name"
                    id="lastName"
                    name="lastName"
                    type="text"
                    placeholder="Last name"
                    autoComplete="family-name"
                    value={formData.lastName}
                    onChange={handleChange}
                  />
                </>
              )}

              <Field
                label="Email Address"
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email address"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
              />

              <div className={styles.field}>
                <label className={styles.label} htmlFor="password">
                  Password
                </label>
                <div className={styles.passwordWrap}>
                  <input
                    id="password"
                    name="password"
                    className={styles.input}
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className={styles.eyeButton}
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  className={`${styles.banner} ${styles.bannerError}`}
                  role="alert"
                >
                  {error}
                </div>
              )}
              {success && (
                <div
                  className={`${styles.banner} ${styles.bannerSuccess}`}
                  role="status"
                >
                  {success}
                </div>
              )}

              <button
                type="submit"
                className={styles.submit}
                disabled={isLoading}
              >
                {isLoading ? <span className={styles.spinner} /> : null}
                {submitLabel}
                {!isLoading && <ArrowRight size={16} />}
              </button>
            </form>

            <div className={styles.divider}>Additional options</div>

            <p className={styles.switchText}>
              {isLogin ? "Don't have an account?" : "Already have an account?"}
              <button
                type="button"
                className={styles.switchLink}
                onClick={switchMode}
              >
                {isLogin ? "Create an account" : "Back to sign in"}
              </button>
            </p>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
