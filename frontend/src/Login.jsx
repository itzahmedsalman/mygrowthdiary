
import { useState } from "react";
import "./Login.css";

function Login({ onLogin, onCreateAccount }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (onLogin) {
      onLogin({ email, password });
    } else {
      setError("Login interface is ready. Backend authentication is not connected yet.");
    }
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
            <span className="login-eyebrow">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>
              Continue your journey of learning and personal growth.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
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
                  placeholder="Enter your password"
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

            <div className="login-options">
              <label className="remember-label">
                <input type="checkbox" />
                Remember me
              </label>
              <button
                type="button"
                className="forgot-button"
                onClick={() =>
                  setError("Password recovery will be available after backend integration.")
                }
              >
                Forgot password?
              </button>
            </div>

            {error && <div className="login-error">{error}</div>}

            <button type="submit" className="login-submit">
              Sign In <span>→</span>
            </button>
          </form>

          <div className="login-divider">
            <span>YOUR GROWTH JOURNEY STARTS HERE</span>
          </div>

          <p className="signup-text">
            Don't have an account?
            <button
              type="button"
              onClick={onCreateAccount}
            >
              Create account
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
