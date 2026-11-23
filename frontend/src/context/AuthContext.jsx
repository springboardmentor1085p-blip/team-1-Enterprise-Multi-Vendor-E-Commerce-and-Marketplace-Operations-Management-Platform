import React, {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../lib/firebase";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("userProfile");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem("userProfile");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }

    try {
      const unsubscribe = onAuthStateChanged(
        auth,
        (firebaseUser) => {
          if (firebaseUser) {
            setUser(firebaseUser);
            try {
              const savedProfile = JSON.parse(
                localStorage.getItem("userProfile") || "null"
              );
              setProfile(savedProfile);
            } catch (error) {
              console.error("Invalid user profile:", error);
              setProfile(null);
            }
          }
          setLoading(false);
        },
        (error) => {
          console.warn("Firebase auth state change warning:", error);
          setLoading(false);
        }
      );

      const timeout = setTimeout(() => setLoading(false), 500);

      return () => {
        unsubscribe?.();
        clearTimeout(timeout);
      };
    } catch (e) {
      setLoading(false);
    }
  }, []);

  const updateProfile = (data) => {
    localStorage.setItem("userProfile", JSON.stringify(data));
    setProfile(data);
    setUser(data);
  };

  const logoutProfile = () => {
    localStorage.removeItem("userProfile");
    localStorage.removeItem("token");
    setProfile(null);
    setUser(null);
    if (auth) {
      signOut(auth).catch(() => {});
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        updateProfile,
        logoutProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
