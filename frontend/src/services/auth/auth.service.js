import { apiClient } from "../core/api.client.js";

async function register(userData) {
  try {
    const response = await apiClient.post("/api/auth/register", userData);
    return { user: response.data.user };
  } catch (error) {
    throw handleAuthError(error);
  }
}

async function login(credentials) {
  try {
    const response = await apiClient.post("/api/auth/login", credentials);
    const { user, token } = response.data;

    // token እና user ን በ browser ውስጥ አስቀምጥ
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));

    return { user, token };
  } catch (error) {
    throw handleAuthError(error);
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

function getStoredToken() {
  return localStorage.getItem("token");
}

function getStoredUser() {
  const userJson = localStorage.getItem("user");
  if (!userJson) return null;
  try {
    return JSON.parse(userJson);
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

// ከ backend የሚመጣ ስህተትን ወደ ግልጽ መልእክት ይቀይራል
function handleAuthError(error) {
  if (!error.response) {
    if (error.code === "ECONNABORTED") {
      return new Error("Request timed out. Please try again.");
    }
    return new Error(
      "Unable to connect to server. Please check your connection.",
    );
  }

  const status = error.response.status;
  const backendMessage = error.response.data?.msg;

  if (status === 500) {
    return new Error(
      "Something went wrong on our end. Please try again later.",
    );
  }
  return new Error(backendMessage || "An unexpected error occurred.");
}

export const authService = {
  register,
  login,
  logout,
  getStoredToken,
  getStoredUser,
};
