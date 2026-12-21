import axios from "axios";
import { base_url } from "../config/config";

let cachedAccessToken = null;

async function fetchFreshAccessToken() {
  const res = await axios.post(`${base_url}/auth/refresh`, null, {
    withCredentials: true,
  });
  const token = res.data?.accessToken || null;
  cachedAccessToken = token;
  return token;
}

export function clearCachedAccessToken() {
  cachedAccessToken = null;
}

const apiClient = axios.create({
  baseURL: base_url,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(async (config) => {
  if (!cachedAccessToken) {
    await fetchFreshAccessToken();
  }
  if (cachedAccessToken) {
    config.headers.Authorization = `Bearer ${cachedAccessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest?._retry) {
      originalRequest._retry = true;
      cachedAccessToken = null;
      try {
        const newToken = await fetchFreshAccessToken();
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        }
      } catch (refreshErr) {
        cachedAccessToken = null;
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
