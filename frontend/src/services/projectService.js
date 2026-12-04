import api from "../api/axios";

export const getProjects = async (params = {}) => {
  const response = await api.get("/projects/", {
    params,
  });

  return response.data;
};

export const getProject = async (projectId) => {
  const response = await api.get(
    `/projects/${projectId}`
  );

  return response.data;
};

export const createProject = async (data) => {
  const response = await api.post("/projects/", data);

  return response.data;
};

export const updateProject = async (projectId, data) => {
  const response = await api.put(
    `/projects/${projectId}`,
    data
  );

  return response.data;
};

export const deleteProject = async (projectId) => {
  const response = await api.delete(
    `/projects/${projectId}`
  );

  return response.data;
};

export const getProjectFinancialSummary = async (projectId) => {
  const response = await api.get(
    `/projects/${projectId}/financial-summary`
  );

  return response.data;
};
