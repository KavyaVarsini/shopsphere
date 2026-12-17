import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import "../styles/login.css";

const Login = ({ onLogin }) => {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "register" ? "/auth/register" : "/auth/login";
      const payload =
        mode === "register"
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await api.post(endpoint, payload);

      localStorage.setItem("token", res.data.token);
      if (res.data.user) {
        localStorage.setItem("user", JSON.stringify(res.data.user));
      }
      onLogin(res.data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (mode === "register" ? "Unable to create account" : "Invalid email or password")
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const fillDemoCredentials = (role) => {
    setMode("login");
    if (role === "admin") {
      setEmail("admin@shopsphere.com");
      setPassword("admin123");
    } else {
      setEmail("john@shopsphere.com");
      setPassword("user123");
    }
    setError("");
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <div className="login-brand">
          <div className="login-brand-icon" aria-hidden="true">
            <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h1 className="login-brand-title">ShopSphere</h1>
            <p className="login-brand-subtitle">Commerce Analytics &amp; Customer Portal</p>
          </div>
        </div>

        <form className="login-card" onSubmit={handleSubmit}>
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={`auth-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={`auth-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Create Account
            </button>
          </div>

          <div>
            <h2 className="login-heading">
              {mode === "register" ? "Create Customer Account" : "Sign in to ShopSphere"}
            </h2>
            <p className="login-subheading">
              {mode === "register"
                ? "Register to browse products and place real-time orders."
                : "Access the Admin Analytics Suite or Customer Storefront."}
            </p>
          </div>

          {error && <div className="login-error" role="alert">{error}</div>}

          {mode === "register" && (
            <div className="form-group">
              <label className="form-label" htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                className="form-control"
                type="text"
                placeholder="Priya Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              className="form-control"
              type="email"
              placeholder="name@shopsphere.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <div className="password-field-wrapper">
              <input
                id="login-password"
                className="form-control"
                type={showPassword ? "text" : "password"}
                placeholder={mode === "register" ? "At least 6 characters" : "Enter your password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                minLength={mode === "register" ? 6 : undefined}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary login-submit-btn" disabled={loading}>
            {loading
              ? mode === "register"
                ? "Creating Account..."
                : "Signing in..."
              : mode === "register"
                ? "Create Account"
                : "Sign In"}
          </button>

          <div className="login-demo-box">
            <span>Quick Demo Fill</span>
            <div className="login-demo-actions">
              <button
                type="button"
                className="btn btn-secondary login-demo-btn"
                onClick={() => fillDemoCredentials("admin")}
              >
                Demo Admin
              </button>
              <button
                type="button"
                className="btn btn-secondary login-demo-btn"
                onClick={() => fillDemoCredentials("customer")}
              >
                Demo Customer
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
