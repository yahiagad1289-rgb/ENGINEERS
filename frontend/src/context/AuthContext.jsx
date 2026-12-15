
import {
  createContext,
  useContext,
  useState,
  useEffect,
} from "react";

import { jwtDecode } from "jwt-decode";

const AuthContext = createContext(null);

const TOKEN_KEY = "token";
const USER_KEY = "user";

function normalizeUser(user = {}, decoded = {}) {
  return {
    ...decoded,
    ...user,
    id: user.id || decoded.id || decoded.userId || decoded.sub,
    email: user.email || decoded.email,
    full_name: user.full_name || decoded.full_name,
    role: (user.role || decoded.role || "").toLowerCase(),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = () => {
      const token = localStorage.getItem(TOKEN_KEY);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const decoded = jwtDecode(token);

        if (!decoded.exp || decoded.exp * 1000 <= Date.now()) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setUser(null);
        } else {
          const savedUser = JSON.parse(
            localStorage.getItem(USER_KEY) || "{}"
          );

          setUser(normalizeUser(savedUser, decoded));
        }
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setUser(null);
      }

      setLoading(false);
    };

    restoreSession();

    const handleUnauthorized = () => {
      setUser(null);
    };

    window.addEventListener(
      "auth:unauthorized",
      handleUnauthorized
    );

    return () => {
      window.removeEventListener(
        "auth:unauthorized",
        handleUnauthorized
      );
    };
  }, []);

  const login = (token, userData) => {
    const decoded = jwtDecode(token);

    if (!decoded.exp || decoded.exp * 1000 <= Date.now()) {
      throw new Error("Your login session has expired.");
    }

    const loggedInUser = normalizeUser(userData, decoded);

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(loggedInUser));

    setUser(loggedInUser);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    setUser(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}


