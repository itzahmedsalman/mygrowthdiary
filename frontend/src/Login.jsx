import { useState } from "react";
import "./Login.css";
import { api } from "./services/api";

function Login({ onLogin }) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (isRegisterMode && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      if (isRegisterMode) {
        await api.register({
          name: name.trim(),
          email: email.trim(),
          password,
        });
      }

      const authData = await api.login({
        email: email.trim(),
        password,
      });

      if (onLogin) {
        onLogin(authData, rememberMe);
      }
    } catch (err) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    setIsRegisterMode(!isRegisterMode);
    setError("");
  }

  return (
    <div className="login-page">
      <div className="login-decoration decoration-one"></div>
      <div className="login-decoration decoration-two"></div>

      <div className="login-container">
        <div className="login-brand">
          <div className="login-logo">📖</div>
          <h1>MyGrowthDiary</h1>
          <p>Learn · Build · Grow</p>
        </div>

        <div className="login-card">
          <div className="login-heading">
            <span className="login-eyebrow">
              {isRegisterMode ? "GET STARTED" : "WELCOME BACK"}
            </span>
            <h2>
              {isRegisterMode ? "Create your account" : "Sign in to your account"}
            </h2>
            <p>
              {isRegisterMode
                ? "Start tracking your academic, skill, and project milestones."
                : "Continue your journey of learning and personal growth."}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {isRegisterMode && (
              <div className="login-field">
                <label htmlFor="login-name">Full Name</label>
                <input
                  id="login-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="login-field">
              <label htmlFor="login-email">Email Address</label>
              <input
                id="login-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="login-field">
              <label htmlFor="login-password">Password</label>
              <div className="password-wrapper">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    isRegisterMode
                      ? "Create a password (min 6 chars)"
                      : "Enter your password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {!isRegisterMode && (
              <div className="login-options">
                <label className="remember-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  className="forgot-button"
                  onClick={() =>
                    setError("Create a new account below or sign in with your registered email.")
                  }
                >
                  Forgot password?
                </button>
              </div>
            )}

            {error && <div className="login-error">{error}</div>}

            <button type="submit" className="login-submit" disabled={loading}>
              {loading
                ? isRegisterMode
                  ? "Creating Account..."
                  : "Signing In..."
                : isRegisterMode
                ? "Create Account"
                : "Sign In"}{" "}
              <span>→</span>
            </button>
          </form>

          <div className="login-divider">
            <span>YOUR GROWTH JOURNEY STARTS HERE</span>
          </div>

          <p className="signup-text">
            {isRegisterMode ? "Already have an account?" : "Don't have an account?"}
            <button type="button" onClick={toggleMode} disabled={loading}>
              {isRegisterMode ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>

        <p className="login-footer">
          © 2026 MyGrowthDiary. Keep growing, one day at a time.
        </p>
      </div>
    </div>
  );
}

export default Login;