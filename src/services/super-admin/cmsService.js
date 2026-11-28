
import api from "../../api/axiosInstance";

const BASE_URL = "/cms";

// ==========================================
// BOOKS
// ==========================================

const createBook = async (data) => {
  const response = await api.post(`${BASE_URL}/books`, data);
  return response.data;
};

const getBooks = async (params = {}) => {
  const response = await api.get(`${BASE_URL}/books`, { params });
  return response.data;
};

const getBookById = async (bookId) => {
  const response = await api.get(`${BASE_URL}/books/${bookId}`);
  return response.data;
};

const updateBook = async (bookId, data) => {
  const response = await api.patch(`${BASE_URL}/books/${bookId}`, data);
  return response.data;
};

// ==========================================
// TESTS
// ==========================================

const createTest = async (bookId, data) => {
  const response = await api.post(`${BASE_URL}/books/${bookId}/tests`, data);
  return response.data;
};

const getTests = async (bookId, params = {}) => {
  const response = await api.get(`${BASE_URL}/books/${bookId}/tests`, {
    params,
  });
  return response.data;
};

const getTestById = async (testId) => {
  const response = await api.get(`${BASE_URL}/tests/${testId}`);
  return response.data;
};

const updateTest = async (testId, data) => {
  const response = await api.patch(`${BASE_URL}/tests/${testId}`, data);
  return response.data;
};

const archiveTest = async (testId) => {
  const response = await api.patch(`${BASE_URL}/tests/${testId}/archive`);
  return response.data;
};

// ==========================================
// TEST VERSIONS
// ==========================================

const createTestVersion = async (testId) => {
  const response = await api.post(`${BASE_URL}/tests/${testId}/versions`);
  return response.data;
};

const getTestVersionById = async (versionId) => {
  const response = await api.get(`${BASE_URL}/test-versions/${versionId}`);
  return response.data;
};

const updateTestVersion = async (versionId, data) => {
  const response = await api.patch(
    `${BASE_URL}/test-versions/${versionId}`,
    data
  );
  return response.data;
};

const deleteTestVersion = async (versionId) => {
  const response = await api.delete(`${BASE_URL}/test-versions/${versionId}`);
  return response.data;
};

const getModulesByVersion = async (versionId) => {
  const response = await api.get(
    `${BASE_URL}/test-versions/${versionId}/modules`
  );
  return response.data;
};

const validateTestVersion = async (versionId) => {
  const response = await api.post(
    `${BASE_URL}/test-versions/${versionId}/validate`
  );
  return response.data;
};

const publishTestVersion = async (versionId) => {
  const response = await api.post(
    `${BASE_URL}/test-versions/${versionId}/publish`
  );
  return response.data;
};

// ==========================================
// TEST MODULES
// ==========================================

const createTestModule = async (data) => {
  const response = await api.post(`${BASE_URL}/test-modules`, data);
  return response.data;
};

const getTestModuleById = async (moduleId) => {
  const response = await api.get(`${BASE_URL}/test-modules/${moduleId}`);
  return response.data;
};

const updateTestModule = async (moduleId, data) => {
  const response = await api.patch(
    `${BASE_URL}/test-modules/${moduleId}`,
    data
  );
  return response.data;
};

const getPartsByModule = async (moduleId) => {
  const response = await api.get(
    `${BASE_URL}/test-modules/${moduleId}/parts`
  );
  return response.data;
};

const deleteTestModule = async (moduleId) => {
  const response = await api.delete(`${BASE_URL}/test-modules/${moduleId}`);
  return response.data;
};

// ==========================================
// TEST PARTS
// ==========================================

const createTestPart = async (data) => {
  const response = await api.post(`${BASE_URL}/test-parts`, data);
  return response.data;
};

const getTestPartById = async (partId) => {
  const response = await api.get(`${BASE_URL}/test-parts/${partId}`);
  return response.data;
};

const updateTestPart = async (partId, data) => {
  const response = await api.patch(`${BASE_URL}/test-parts/${partId}`, data);
  return response.data;
};

const getGroupsByPart = async (partId) => {
  const response = await api.get(
    `${BASE_URL}/test-parts/${partId}/groups`
  );
  return response.data;
};

const getQuestionsByPart = async (partId) => {
  const response = await api.get(
    `${BASE_URL}/test-parts/${partId}/questions`
  );
  return response.data;
};

const deleteTestPart = async (partId) => {
  const response = await api.delete(`${BASE_URL}/test-parts/${partId}`);
  return response.data;
};

// ==========================================
// QUESTION GROUPS
// ==========================================

const createQuestionGroup = async (data) => {
  const response = await api.post(`${BASE_URL}/question-groups`, data);
  return response.data;
};

const getQuestionGroupById = async (groupId) => {
  const response = await api.get(`${BASE_URL}/question-groups/${groupId}`);
  return response.data;
};

const updateQuestionGroup = async (groupId, data) => {
  const response = await api.patch(
    `${BASE_URL}/question-groups/${groupId}`,
    data
  );
  return response.data;
};

const deleteQuestionGroup = async (groupId) => {
  const response = await api.delete(
    `${BASE_URL}/question-groups/${groupId}`
  );
  return response.data;
};

// ==========================================
// QUESTIONS
// ==========================================

const createQuestion = async (data) => {
  const response = await api.post(`${BASE_URL}/questions`, data);
  return response.data;
};

const getQuestionById = async (questionId) => {
  const response = await api.get(`${BASE_URL}/questions/${questionId}`);
  return response.data;
};

const updateQuestion = async (questionId, data) => {
  const response = await api.patch(
    `${BASE_URL}/questions/${questionId}`,
    data
  );
  return response.data;
};

const deleteQuestion = async (questionId) => {
  const response = await api.delete(`${BASE_URL}/questions/${questionId}`);
  return response.data;
};

// ==========================================
// ANSWER KEYS
// ==========================================

const createAnswerKey = async (data) => {
  const response = await api.post(`${BASE_URL}/answer-keys`, data);
  return response.data;
};

const getAnswerKeyById = async (answerKeyId) => {
  const response = await api.get(`${BASE_URL}/answer-keys/${answerKeyId}`);
  return response.data;
};

const getAnswerKeyByQuestion = async (questionId) => {
  const response = await api.get(
    `${BASE_URL}/questions/${questionId}/answer-key`
  );
  return response.data;
};

const updateAnswerKey = async (answerKeyId, data) => {
  const response = await api.patch(
    `${BASE_URL}/answer-keys/${answerKeyId}`,
    data
  );
  return response.data;
};

const deleteAnswerKeyByQuestion = async (questionId) => {
  const response = await api.delete(
    `${BASE_URL}/questions/${questionId}/answer-key`
  );
  return response.data;
};

// ==========================================
// BAND CONVERSIONS
// ==========================================

const createBandConversion = async (data) => {
  const response = await api.post(`${BASE_URL}/band-conversions`, data);
  return response.data;
};

const getBandConversionById = async (conversionId) => {
  const response = await api.get(
    `${BASE_URL}/band-conversions/${conversionId}`
  );
  return response.data;
};

const getBandConversionsByVersion = async (versionId) => {
  const response = await api.get(
    `${BASE_URL}/test-versions/${versionId}/band-conversions`
  );
  return response.data;
};

const deleteBandConversion = async (conversionId) => {
  const response = await api.delete(
    `${BASE_URL}/band-conversions/${conversionId}`
  );
  return response.data;
};

// ==========================================
// BULK IMPORT
// ==========================================

const bulkImportTest = async (data) => {
  const response = await api.post(`${BASE_URL}/bulk-import`, data);
  return response.data;
};

// ==========================================
// LISTENING AUDIO
// ==========================================

const uploadPartAudio = async (partId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    `${BASE_URL}/test-parts/${partId}/audio`,
    formData,
    {
      headers: {
        "Content-Type": false,
      },
    }
  );

  return response.data;
};

const getPartAudio = async (partId) => {
  const response = await api.get(
    `${BASE_URL}/test-parts/${partId}/audio`,
    {
      responseType: "blob",
    }
  );

  return response.data;
};

const deletePartAudio = async (partId) => {
  const response = await api.delete(
    `${BASE_URL}/test-parts/${partId}/audio`
  );

  return response.data;
};

// ==========================================
// CMS SERVICE EXPORTS
// ==========================================

const cmsService = {
  // Books
  createBook,
  getBooks,
  getBookById,
  updateBook,

  // Tests
  createTest,
  getTests,
  getTestById,
  updateTest,
  archiveTest,

  // Versions
  createTestVersion,
  getTestVersionById,
  updateTestVersion,
  deleteTestVersion,
  getModulesByVersion,
  validateTestVersion,
  publishTestVersion,

  // Modules
  createTestModule,
  getTestModuleById,
  updateTestModule,
  getPartsByModule,
  deleteTestModule,

  // Parts
  createTestPart,
  getTestPartById,
  updateTestPart,
  getGroupsByPart,
  getQuestionsByPart,
  deleteTestPart,

  // Groups
  createQuestionGroup,
  getQuestionGroupById,
  updateQuestionGroup,
  deleteQuestionGroup,

  // Questions
  createQuestion,
  getQuestionById,
  updateQuestion,
  deleteQuestion,

  // Answer keys
  createAnswerKey,
  getAnswerKeyById,
  getAnswerKeyByQuestion,
  updateAnswerKey,
  deleteAnswerKeyByQuestion,

  // Band conversions
  createBandConversion,
  getBandConversionById,
  getBandConversionsByVersion,
  deleteBandConversion,

  // Bulk import
  bulkImportTest,

  // Audio
  uploadPartAudio,
  getPartAudio,
  deletePartAudio,
};

export default cmsService;
