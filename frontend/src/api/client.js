

import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:3000/api",

  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT to every API request when available.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle expired or invalid authentication sessions.
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const url = error.config?.url || "";

    const isAuthenticationRequest =
      url.includes("/auth/login") ||
      url.includes("/auth/register");

    if (
      error.response?.status === 401 &&
      !isAuthenticationRequest &&
      localStorage.getItem("token")
    ) {
      localStorage.removeItem("token");

      window.dispatchEvent(
        new Event("auth:unauthorized")
      );
    }

    return Promise.reject(error);
  }
);

export default api;

