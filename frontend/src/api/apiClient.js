import axios from "axios";
import { base_url } from "../config/config";

let cachedAccessToken = null;
let refreshPromise = null;

export function setCachedAccessToken(token) {
  cachedAccessToken = token || null;
}

export function getCachedAccessToken() {
  return cachedAccessToken;
}

export function clearCachedAccessToken() {
  cachedAccessToken = null;
}

async function fetchFreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${base_url}/auth/refresh`, null, {
        withCredentials: true,
      })
      .then((res) => {
        const token = res.data?.accessToken || null;
        cachedAccessToken = token;
        return token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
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
