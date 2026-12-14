
import { createContext, useContext, useState, useEffect } from "react";
import { jwtDecode } from "jwt-decode";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      try {
        const decoded = jwtDecode(token);

        if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
          localStorage.removeItem("token");
          return;
        }

        setUser({
          ...decoded,
          id: decoded.id || decoded.userId || decoded.sub,
          role: decoded.role,
        });
      } catch {
        localStorage.removeItem("token");
      }
    }
  }, []);

  const login = (token) => {
    try {
      const decoded = jwtDecode(token);

      if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
        throw new Error("Token expired");
      }

      localStorage.setItem("token", token);

      setUser({
        ...decoded,
        id: decoded.id || decoded.userId || decoded.sub,
        role: decoded.role,
      });
    } catch (error) {
      localStorage.removeItem("token");
      setUser(null);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
