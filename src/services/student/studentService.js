import api from "../../api/axiosInstance";


const unwrap = (response) => response.data;

const studentService = {
  // Student profile
  getProfile: () => api.get("/users/me").then(unwrap),

  // Overall attempts
  getAttempts: () => api.get("/attempts").then(unwrap),

  // Student results
  getResults: (page = 1, limit = 10) =>
    api
      .get("/results", {
        params: { page, limit },
      })
      .then(unwrap),

  // Practice history
  getPracticeHistory: (page = 1, limit = 5) =>
    api
      .get("/practice/history", {
        params: { page, limit },
      })
      .then(unwrap),

  // Mock test history
  getMockHistory: (page = 1, limit = 5) =>
    api
      .get("/mock/history", {
        params: { page, limit },
      })
      .then(unwrap),
};

export default studentService;
