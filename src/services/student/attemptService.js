
import api from "../../api/axiosInstance";

const unwrap = (response) => response.data;

const encode = (value) => encodeURIComponent(value);

const requireId = (value, label) => {
  if (!value) {
    throw new Error(`${label} is required.`);
  }
};

const attemptService = {
  // ======================================================
  // ATTEMPT APIs
  // ======================================================

  getAttempt: (attemptId) => {
    requireId(attemptId, "Attempt ID");

    return api.get(`/attempts/${encode(attemptId)}`).then(unwrap);
  },

  getQuestions: (attemptId) => {
    requireId(attemptId, "Attempt ID");

    return api
      .get(`/attempts/${encode(attemptId)}/questions`)
      .then(unwrap);
  },


  getListeningAudio: (attemptId, partId, options = {}) => {
    requireId(attemptId, "Attempt ID");
    requireId(partId, "Part ID");

    return api.get(
      `/attempts/${encode(attemptId)}/parts/${encode(partId)}/audio`,
      {
        responseType: "blob",
        signal: options.signal,
      }
    );
  },


  getAnswers: (attemptId) => {
    requireId(attemptId, "Attempt ID");

    return api
      .get(`/attempts/${encode(attemptId)}/answers`)
      .then(unwrap);
  },

  saveAnswer: (attemptId, questionId, answer) => {
    requireId(attemptId, "Attempt ID");
    requireId(questionId, "Question ID");

    return api
      .put(
        `/attempts/${encode(attemptId)}/answers/${encode(questionId)}`,
        { answer }
      )
      .then(unwrap);
  },

  submitAttempt: (attemptId) => {
    requireId(attemptId, "Attempt ID");

    return api
      .post(`/attempts/${encode(attemptId)}/submit`)
      .then(unwrap);
  },

  getResult: (attemptId) => {
    requireId(attemptId, "Attempt ID");

    return api
      .get(`/attempts/${encode(attemptId)}/result`)
      .then(unwrap);
  },

  // ======================================================
  // SPEAKING APIs
  // ======================================================


  getSpeakingSubmissions: (attemptId) => {
    requireId(attemptId, "Attempt ID");

    return api
      .get(`/speaking/attempts/${encode(attemptId)}/submissions`)
      .then(unwrap);
  },


  createSpeakingSubmission: (attemptId, payload) => {
    requireId(attemptId, "Attempt ID");

    return api
      .post(
        `/speaking/attempts/${encode(attemptId)}/submissions`,
        payload
      )
      .then(unwrap);
  },


  uploadSpeakingRecording: (submissionId, recording, durationSeconds) => {
    requireId(submissionId, "Speaking submission ID");

    if (!(recording instanceof Blob)) {
      throw new Error("A valid audio recording is required.");
    }

    const formData = new FormData();

    formData.append("recording", recording, recording.name || "speaking-recording.webm");

    if (durationSeconds !== undefined && durationSeconds !== null) {
      formData.append("durationSeconds", String(durationSeconds));
    }


    const uploadedFile = formData.get("recording");

    console.log("[FRONTEND SPEAKING UPLOAD DEBUG]", {
      isBlob: uploadedFile instanceof Blob,
      isFile: uploadedFile instanceof File,
      name: uploadedFile?.name,
      type: uploadedFile?.type,
      size: uploadedFile?.size,
      formDataEntries: [...formData.entries()].map(([key, value]) => ({
        key,
        isBlob: value instanceof Blob,
        name: value?.name,
        type: value?.type,
        size: value?.size,
      })),
    });
    return api
      .post(
        `/speaking/submissions/${encode(submissionId)}/recordings`,
        formData
      )
      .then(unwrap);
  },


  completeSpeakingSubmission: (submissionId, payload = {}) => {
    requireId(submissionId, "Submission ID");

    return api
      .post(
        `/speaking/submissions/${encode(submissionId)}/complete`,
        payload
      )
      .then(unwrap);
  },

  withdrawSpeakingConsent: (submissionId, payload = {}) => {
    requireId(submissionId, "Submission ID");

    return api
      .post(
        `/speaking/submissions/${encode(submissionId)}/withdraw-consent`,
        payload
      )
      .then(unwrap);
  },

  // ======================================================
  // WRITING APIs
  // ======================================================

  submitWriting: (attemptId, payload) => {
    requireId(attemptId, "Attempt ID");

    return api
      .post(`/writing/attempts/${encode(attemptId)}/submissions`, payload)
      .then(unwrap);
  },

  getMyWritingSubmissions: (params = {}) => {
    return api.get("/writing/submissions", { params }).then(unwrap);
  },

  getWritingSubmissionById: (submissionId) => {
    requireId(submissionId, "Submission ID");

    return api
      .get(`/writing/submissions/${encode(submissionId)}`)
      .then(unwrap);
  },
};

export default attemptService;
