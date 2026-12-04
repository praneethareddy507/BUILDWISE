export const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
};

export const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN");
};