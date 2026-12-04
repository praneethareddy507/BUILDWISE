export const getErrorMessage = (
  error,
  fallback = "Something went wrong."
) => {
  if (!error.response) {
    if (error.code === "ECONNABORTED") {
      return "Request timed out. Please try again.";
    }

    if (error.code === "ERR_NETWORK") {
      return "Unable to connect to the server. Check your connection.";
    }

    return error.message || fallback;
  }

  const status = error.response.status;
  const detail = error.response.data?.detail;

  if (status === 500) {
    const requestId =
      error.response.data?.request_id ||
      error.response.headers?.["x-request-id"];

    return requestId
      ? `Internal server error. Request ID: ${requestId}`
      : "Internal server error. Please try again.";
  }

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || "Invalid input")
      .join(", ");
  }

  switch (status) {
    case 400:
      return "Invalid request.";

    case 401:
      return "Authentication failed or session expired.";

    case 403:
      return "You do not have permission.";

    case 404:
      return "Requested record was not found.";

    case 409:
      return "Record already exists or conflicts with existing data.";

    case 422:
      return "Please enter valid information.";

    case 429:
      return "Too many requests. Please try again later.";

    default:
      return fallback;
  }
};