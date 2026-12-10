import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  timeout: 90000, // AI calls can take a while
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("vivaquo_token") || localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired or invalid token sends the user back to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginCall = /^\/auth\/(?!me)/.test(err.config?.url || "");
    if (err.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem("vivaquo_token");
      localStorage.removeItem("token");
      localStorage.removeItem("vivaquo_user");
      window.location.replace("/login");
    }
    return Promise.reject(err);
  },
);

export const errorMessage = (err) =>
  err.response?.data?.message || "Cannot reach the server. Please try again";

export default api;
