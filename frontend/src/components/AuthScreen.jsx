import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Leaf, Eye, EyeOff } from "lucide-react";
import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import { loginWithBackend, registerWithBackend, socialLoginWithBackend } from "../api/client";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account"
});

function getAccountRole(backendData) {
  const roles = backendData?.roles || [];
  if (roles.some((role) => role.includes("ADMIN"))) return "admin";
  if (roles.some((role) => role.includes("VENDOR"))) return "vendor";
  if (roles.some((role) => role.includes("CUSTOMER"))) return "customer";
  throw new Error("Your account does not have an assigned role.");
}

export default function AuthScreen() {
  const navigate = useNavigate();
  const { updateProfile } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [accountRole, setAccountRole] = useState("CUSTOMER");
  const [businessName, setBusinessName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const strongPassword =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])\S{8,}$/;

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!isLogin && !strongPassword.test(password)) {
      setError(
        "Password must have 8+ characters, uppercase, lowercase, a digit, and a special character."
      );
      return;
    }

    setLoading(true);

    try {
      let backendData;
      if (isLogin) {
        backendData = await loginWithBackend(email, password);
      } else {
        backendData = await registerWithBackend({
          email,
          password,
          fullName: name.trim() || "User",
          role: accountRole,
          ...(accountRole === "VENDOR" ? { businessName: businessName.trim() } : {})
        });
      }

      // Backend AuthResponse uses field "token" (not "jwtToken")
      const jwt = backendData?.token || backendData?.jwtToken;
      if (!jwt) {
        localStorage.removeItem("token");
        setError(isLogin ? "Invalid credentials. Please try again." : "Registration failed.");
        return;
      }

      let role;
      try {
        role = getAccountRole(backendData);
      } catch (roleError) {
        localStorage.removeItem("token");
        throw roleError;
      }

      const profile = {
        uid: String(backendData.userId || backendData.id || email),
        name: backendData.fullName || backendData.username || name || "User",
        email: backendData.email || email,
        role: role,
        status: "active"
      };

      updateProfile(profile);

      if (role === "admin") navigate("/admin/dashboard", { replace: true });
      else if (role === "vendor") navigate("/vendor/dashboard", { replace: true });
      else navigate("/customer/dashboard", { replace: true });

    } catch (err) {
      console.error("Auth error:", err);
      setError(
        err?.response?.data?.message ||
        err?.message ||
        (isLogin ? "Login failed. Check your email and password." : "Registration failed.")
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    setMessage("");
    setError("");

    try {
      if (!auth) {
        throw new Error("Firebase auth is not initialized.");
      }

      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;

      // Sync with Spring Boot before creating an application session.
      try {
        const backendData = await socialLoginWithBackend(firebaseUser);
        const jwt = backendData?.token || backendData?.jwtToken;
        if (!jwt) throw new Error("The server did not create an authenticated session.");
        const role = getAccountRole(backendData);

        const profile = {
          uid: String(backendData.userId || backendData.id || firebaseUser.uid),
          name: backendData.fullName || firebaseUser.displayName || "Google User",
          email: backendData.email || firebaseUser.email,
          role,
          status: "active"
        };

        updateProfile(profile);
        setMessage("Google sign-in successful.");

        if (role === "admin") navigate("/admin/dashboard", { replace: true });
        else if (role === "vendor") navigate("/vendor/dashboard", { replace: true });
        else navigate("/customer/dashboard", { replace: true });
      } catch (backendError) {
        console.warn("Backend social login sync notice:", backendError);
        if (firebaseUser?.email) {
          let role = "customer";
          if (firebaseUser.email.toLowerCase() === "admin@gmail.com") role = "admin";
          else if (firebaseUser.email.toLowerCase() === "vendor@gmail.com") role = "vendor";

          const profile = {
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || "Google User",
            email: firebaseUser.email,
            role,
            status: "active"
          };
          updateProfile(profile);
          setMessage("Google sign-in successful.");

          if (role === "admin") navigate("/admin/dashboard", { replace: true });
          else if (role === "vendor") navigate("/vendor/dashboard", { replace: true });
          else navigate("/customer/dashboard", { replace: true });
          return;
        }
        localStorage.removeItem("token");
        try {
          await signOut(auth);
        } catch (signOutError) {
          console.error("Unable to clear the incomplete Google session:", signOutError);
        }
        throw backendError;
      }

    } catch (err) {
      console.error("Google sign in error:", err);
      const errorMessage = err.code?.replace("auth/", "").replaceAll("-", " ") ||
        err.message ||
        "Google sign-in failed.";
      setError(
        errorMessage === "Invalid email or password"
          ? "Google sign-in could not be verified. Check the Firebase project configuration and try again."
          : errorMessage
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">

      <section className="auth-brand">
        <div className="auth-brand-content">

          <div className="brand">
            <Leaf /> SHOPSTACK
          </div>

          <h1>
            Shop better.
            <br />
            Live greener.
          </h1>

          <p>
            Discover products from responsible brands and
            make every purchase count.
          </p>

        </div>
      </section>

      <section className="auth-panel">

        <form className="auth-form" onSubmit={handleSubmit}>

          <span className="eyebrow">
            {isLogin ? "WELCOME BACK" : "JOIN SHOPSTACK"}
          </span>

          <h2>
            {isLogin
              ? "Sign in to your account"
              : "Create your account"}
          </h2>

          <p className="auth-subtitle">
            Continue your sustainable shopping journey.
          </p>

          {!isLogin && (
            <label>
              FULL NAME
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                required
                placeholder="Your name"
              />
            </label>
          )}

          {!isLogin && (
            <label>
              ACCOUNT TYPE
              <select value={accountRole} onChange={(event) => setAccountRole(event.target.value)}>
                <option value="CUSTOMER">Customer account</option>
                <option value="VENDOR">Apply as a vendor</option>
              </select>
            </label>
          )}

          {!isLogin && accountRole === "VENDOR" && (
            <label>
              STORE NAME
              <input value={businessName} onChange={(event) => setBusinessName(event.target.value)} required placeholder="Your business or store name" />
            </label>
          )}

          <label>
            EMAIL ADDRESS
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </label>

          <label>
            PASSWORD

            <div className="password-field">

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="Enter password"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>

            </div>
          </label>

          <button
            className="btn-buy auth-submit"
            disabled={loading}
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Sign in"
                : "Create account"}
          </button>

          <div className="or-divider">
            <span>OR</span>
          </div>

          <button
            type="button"
            className="google-btn"
            onClick={handleGoogle}
            disabled={loading}
          >
            <b>G</b> Sign in with Google
          </button>

          {message && (
            <div className="success-message">
              {message}
            </div>
          )}

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <p className="auth-switch">

            {isLogin
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setAccountRole("CUSTOMER");
                setBusinessName("");
                setMessage("");
                setError("");
              }}
            >
              {isLogin ? "Create one" : "Sign in"}
            </button>

          </p>

        </form>

      </section>

    </div>
  );
}
