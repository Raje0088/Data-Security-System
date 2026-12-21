import apiClient from "./apiClient";

export const createUserApi = async (payload) => {
  const res = await apiClient.post("/users/createUser", payload);
  return res.data;
};

export const updateUserApi = async (id, payload) => {
  const res = await apiClient.put(`/users/updateUser/${id}`, payload);
  return res.data;
};

export const listActiveUsersApi = async () => {
  const res = await apiClient.get("/users/search-all-user");
  return res.data?.data || [];
};

export const getUserByIdApi = async (id) => {
  const res = await apiClient.get(`/users/search-by-user/${id}`);
  return res.data?.data || null;
};

export const checkUserIdExistsApi = async (userId, uniqueUserIdGenerator) => {
  const res = await apiClient.get("/users/checked-userId", {
    params: { userId, uniqueUserIdGenerator },
  });
  return Boolean(res.data?.data?.exists);
};

// Soft delete / deactivate only
export const deactivateUserApi = async (id) => {
  const res = await apiClient.delete(`/users/delete-user/${id}`);
  return res.data;
};
