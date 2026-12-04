import api from "../api/axios";

export const getDashboardSummary = async () => {
  const response = await api.get("/dashboard/summary");
  return response.data;
};

export const getProjectStatus = async () => {
  const response = await api.get("/dashboard/project-status");
  return response.data;
};

export const getTenderAnalytics = async () => {
  const response = await api.get("/dashboard/tender-analytics");
  return response.data;
};

export const getExpenseAnalytics = async (projectId) => {
  const response = await api.get(
    "/dashboard/expense-analytics",
    {
      params: projectId
        ? { project_id: projectId }
        : {},
    }
  );

  return response.data;
};

export const getProjectReport = async (projectId) => {
  const response = await api.get(
    `/dashboard/project-report/${projectId}`
  );

  return response.data;
};