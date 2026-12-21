import apiClient from "./apiClient";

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
