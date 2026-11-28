
import api from "../../api/axiosInstance";

const unwrap = (response) => response.data;

const resultService = {
  // =====================================================
  // RESULT HISTORY
  // GET /results
  // =====================================================

  getResults: (page = 1, limit = 10, usageType) => {
    const params = { page, limit };

    if (usageType) {
      params.usageType = usageType;
    }

    return api.get("/results", { params }).then(unwrap);
  },

  // =====================================================
  // OVERALL RESULT DETAILS
  // GET /results/:attemptId
  // =====================================================

  getResultByAttemptId: (attemptId) =>
    api
      .get(`/results/${encodeURIComponent(attemptId)}`)
      .then(unwrap),

  // =====================================================
  // OBJECTIVE ANSWER REVIEW
  // GET /results/:attemptId/review
  // =====================================================

  getAttemptReview: (attemptId) =>
    api
      .get(
        `/results/${encodeURIComponent(attemptId)}/review`
      )
      .then(unwrap),

  // =====================================================
  // WRITING AND SPEAKING AI FEEDBACK
  // GET /results/:attemptId/feedback
  // =====================================================

  getAttemptFeedback: (attemptId) =>
    api
      .get(
        `/results/${encodeURIComponent(attemptId)}/feedback`
      )
      .then(unwrap),

  // =====================================================
  // RESULT AND EVALUATION STATUS
  // GET /results/:attemptId/status
  // =====================================================

  getAttemptStatus: (attemptId) =>
    api
      .get(
        `/results/${encodeURIComponent(attemptId)}/status`
      )
      .then(unwrap),
};

export default resultService;
