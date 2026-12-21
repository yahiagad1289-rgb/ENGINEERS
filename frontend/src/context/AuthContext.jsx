

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";

const AuthContext = createContext(null);
const TOKEN_KEY = "token";

function normalizeRole(role) {
  const value = String(role ?? "rider").trim().toLowerCase();
  return value === "admin" ? "admin" : "rider";
}

function createSession(token, apiUser = null) {
  if (!token || typeof token !== "string") {
    throw new Error("A valid authentication token was not provided.");
  }

  let decoded;

  try {
    decoded = jwtDecode(token);
  } catch {
    throw new Error("The server returned an invalid authentication token.");
  }

  if (!decoded.exp || decoded.exp * 1000 <= Date.now()) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const user = {
    ...decoded,
    ...(apiUser || {}),
    id: apiUser?.id ?? decoded.id ?? decoded.userId ?? decoded.sub,
    full_name: apiUser?.full_name ?? decoded.full_name ?? "",
    email: apiUser?.email ?? decoded.email ?? "",
    role: normalizeRole(apiUser?.role ?? decoded.role),
  };

  if (!user.id) {
    throw new Error("The authentication token does not contain a user ID.");
  }

  return {
    user,
    token,
    expiresAt: decoded.exp * 1000,
  };
}

function getInitialSession() {
  const token = localStorage.getItem(TOKEN_KEY);

  if (!token) {
    return { user: null, token: null, expiresAt: null };
  }

  try {
    return createSession(token);
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    return { user: null, token: null, expiresAt: null };
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [session, setSession] = useState(getInitialSession);

  const login = useCallback((token, apiUser) => {
    const nextSession = createSession(token, apiUser);

    localStorage.setItem(TOKEN_KEY, token);
    setSession(nextSession);

    return nextSession.user;
  }, []);

  const logout = useCallback((redirect = true) => {
    localStorage.removeItem(TOKEN_KEY);

    setSession({
      user: null,
      token: null,
      expiresAt: null,
    });

    if (redirect) {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  // Automatically log out when the JWT expires.
  useEffect(() => {
    if (!session.expiresAt) return undefined;

    const delay = Math.max(0, session.expiresAt - Date.now());

    const timer = window.setTimeout(() => {
      logout(true);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [session.expiresAt, logout]);

  // Synchronize login and logout between browser tabs.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== TOKEN_KEY) return;

      if (!event.newValue) {
        setSession({
          user: null,
          token: null,
          expiresAt: null,
        });

        navigate("/login", { replace: true });
        return;
      }

      try {
        setSession(createSession(event.newValue));
      } catch {
        localStorage.removeItem(TOKEN_KEY);

        setSession({
          user: null,
          token: null,
          expiresAt: null,
        });

        navigate("/login", { replace: true });
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, [navigate]);

  // Handle unauthorized API responses.
  useEffect(() => {
    const handleUnauthorized = () => logout(true);

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener(
        "auth:unauthorized",
        handleUnauthorized
      );
    };
  }, [logout]);

  const value = useMemo(() => ({
    user: session.user,
    token: session.token,
    isAuthenticated: Boolean(session.user && session.token),
    loading: false,
    login,
    logout,
  }), [session, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
}



