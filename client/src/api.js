import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// before every request: attach the token (what you did by hand in Postman)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// after every response: if the token expired, log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = error.config.url.startsWith("/auth/"); // wrong password also gives 401
    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;