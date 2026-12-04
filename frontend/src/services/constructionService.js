import api from "../api/axios";

export const getContractors = async () => {
  const response = await api.get("/contractors");

  return response.data;
};

export const createContractor = async (data) => {
  const response = await api.post("/contractors", data);

  return response.data;
};

export const getTenders = async () => {
  const response = await api.get("/tenders");

  return response.data;
};

export const createTender = async (data) => {
  const response = await api.post("/tenders", data);

  return response.data;
};

export const getTenderApplications = async () => {
  const response = await api.get("/tender-applications");

  return response.data;
};

export const createTenderApplication = async (data) => {
  const response = await api.post(
    "/tender-applications",
    data
  );

  return response.data;
};

export const updateTenderApplicationDecision = async (
  applicationId,
  data
) => {
  const response = await api.patch(
    `/tender-applications/${applicationId}/decision`,
    data
  );

  return response.data;
};

export const getContracts = async () => {
  const response = await api.get("/contracts");

  return response.data;
};

export const generateContract = async (data) => {
  const response = await api.post(
    "/contracts/generate",
    data
  );

  return response.data;
};

export const createContract = async (data) => {
  const response = await api.post("/contracts", data);

  return response.data;
};

export const getBOQItems = async (params = {}) => {
  const response = await api.get("/boq", {
    params,
  });

  return response.data;
};

export const createBOQItem = async (data) => {
  const response = await api.post("/boq", data);

  return response.data;
};

export const getExpenses = async (params = {}) => {
  const response = await api.get("/expenses", {
    params,
  });

  return response.data;
};

export const createExpense = async (data) => {
  const response = await api.post("/expenses", data);

  return response.data;
};