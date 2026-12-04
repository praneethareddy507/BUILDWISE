
import api from "../api/axios";

export const getLabourers = async (params = {}) => {
  const response = await api.get("/labourers", {
    params,
  });

  return response.data;
};

export const getLabourer = async (labourerId) => {
  const response = await api.get(
    `/labourers/${labourerId}`
  );

  return response.data;
};

export const createLabourer = async (data) => {
  const response = await api.post("/labourers", data);

  return response.data;
};
export const getAttendance = async (params = {}) => {
  const response = await api.get("/attendance", {
    params,
  });

  return response.data;
};

export const createAttendance = async (data) => {
  const response = await api.post("/attendance", data);

  return response.data;
};
export const calculateWages = async (data) => {
  const response = await api.post(
    "/wages/calculate",
    data
  );

  return response.data;
};

export const generatePayment = async (data) => {
  const response = await api.post(
    "/payments/generate",
    data
  );

  return response.data;
};

export const getPayments = async () => {
  const response = await api.get("/payments");

  return response.data;
};

export const getPayment = async (paymentId) => {
  const response = await api.get(
    `/payments/${paymentId}`
  );

  return response.data;
};

export const updatePayment = async (paymentId, data) => {
  const response = await api.patch(
    `/payments/${paymentId}`,
    data
  );

  return response.data;
};
