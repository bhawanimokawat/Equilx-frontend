
import api from "../../api/axiosInstance";

const unwrap = (response) => response.data;

const settingsService = {
  getProfile: () =>
    api.get("/users/me").then(unwrap),

  updateProfile: (payload) =>
    api.patch("/users/me", payload).then(unwrap),

  getSecurity: () =>
    api.get("/users/me/security").then(unwrap),

  changePassword: (currentPassword, newPassword) =>
    api
      .patch("/auth/change-password", {
        currentPassword,
        newPassword,
      })
      .then(unwrap),

  logout: () =>
    api.post("/auth/logout").then(unwrap),
};

export default settingsService;
