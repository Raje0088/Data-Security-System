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

// Country hierarchy rule engine
export const getCountryRules = async () => {
  const res = await apiClient.get("/api/permissions/country-rules");
  return res.data?.data || [];
};

// Normalized geography dropdowns ({ id, name }[])
export const getCountries = async () => {
  const res = await apiClient.get("/api/geography/countries");
  return res.data?.data || [];
};

export const getStates = async (countryId) => {
  const res = await apiClient.get("/api/geography/states", {
    params: { countryId },
  });
  return res.data?.data || [];
};

export const getDistricts = async (stateId) => {
  const res = await apiClient.get("/api/geography/districts", {
    params: { stateId },
  });
  return res.data?.data || [];
};

export const getCities = async (districtId) => {
  const res = await apiClient.get("/api/geography/cities", {
    params: { districtId },
  });
  return res.data?.data || [];
};

export const getPincodes = async (cityId) => {
  const res = await apiClient.get("/api/geography/pincodes", {
    params: { cityId },
  });
  return res.data?.data || [];
};

// Region-wise product permissions
export const listPermissions = async (params = {}) => {
  const res = await apiClient.get("/api/permissions", { params });
  return res.data?.data || [];
};

export const bulkAssignPermissions = async ({
  userId,
  productId,
  items,
  allowOverlap = false,
}) => {
  const res = await apiClient.post("/api/permissions/bulk", {
    userId,
    productId,
    items,
    allowOverlap,
  });
  return res.data?.data;
};

export const updatePermission = async (id, payload) => {
  const res = await apiClient.patch(`/api/permissions/${id}`, payload);
  return res.data?.data;
};

export const deletePermission = async (id) => {
  const res = await apiClient.delete(`/api/permissions/${id}`);
  return res.data?.data;
};
