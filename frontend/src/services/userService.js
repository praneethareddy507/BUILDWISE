import api from "../api/axios";

export const getUsers = async () => {
  const response = await api.get("/users/");

  return response.data;
};

export const getRoles = async () => {
  const response = await api.get("/users/roles");

  return response.data;
};

export const getUser = async (userId) => {
  const response = await api.get(`/users/${userId}`);

  return response.data;
};

export const updateUserRole = async (userId, data) => {
  const response = await api.patch(
    `/users/${userId}/role`,
    data
  );

  return response.data;
};

export const updateUserStatus = async (userId, data) => {
  const response = await api.patch(
    `/users/${userId}/status`,
    data
  );

  return response.data;
};