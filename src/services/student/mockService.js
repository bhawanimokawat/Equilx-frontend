import api from "../../api/axiosInstance";

const unwrap = (response) => response.data;

const mockService = {
  // Get published mock tests
  getTests: (page = 1, limit = 10, category = "") => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (category) {
      params.set("category", category);
    }

    return api
      .get(`/mock/tests?${params.toString()}`)
      .then(unwrap);
  },

  // Get one mock test with modules, parts and questions
  getTestDetails: (testId) => {
    if (!testId) {
      throw new Error("Test ID is required.");
    }

    return api
      .get(`/mock/tests/${testId}`)
      .then(unwrap);
  },

  // Start a mock test attempt
  startTest: (testVersionId, selection = {}) => {
    if (!testVersionId) {
      throw new Error("Test version ID is required.");
    }

    return api
      .post(`/mock/tests/${testVersionId}/start`, selection)
      .then(unwrap);
  },

  // Get logged-in student's mock history
  getHistory: (page = 1, limit = 10) => {
    return api
      .get(`/mock/history?page=${page}&limit=${limit}`)
      .then(unwrap);
  },

  // Get one mock attempt's details
  getHistoryItem: (attemptId) => {
    if (!attemptId) {
      throw new Error("Attempt ID is required.");
    }

    return api
      .get(`/mock/history/${attemptId}`)
      .then(unwrap);
  },
};

export default mockService;
