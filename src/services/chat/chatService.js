
import api from "../../api/axiosInstance";

// ==================================================
// CONVERSATIONS
// ==================================================

export const listConversations = async (instituteId, params = {}) => {
  const response = await api.get(
    `/${instituteId}/conversations`,
    { params }
  );

  return response.data;
};

export const getConversationById = async (
  instituteId,
  conversationId
) => {
  const response = await api.get(
    `/${instituteId}/conversations/${conversationId}`
  );

  return response.data;
};

export const createDirectConversation = async (
  instituteId,
  payload
) => {
  const response = await api.post(
    `/${instituteId}/conversations/direct`,
    payload
  );

  return response.data;
};

export const createGroupConversation = async (
  instituteId,
  payload
) => {
  const response = await api.post(
    `/${instituteId}/conversations/groups`,
    payload
  );

  return response.data;
};

export const updateConversation = async (
  instituteId,
  conversationId,
  payload
) => {
  const response = await api.patch(
    `/${instituteId}/conversations/${conversationId}`,
    payload
  );

  return response.data;
};

export const archiveConversation = async (
  instituteId,
  conversationId
) => {
  const response = await api.post(
    `/${instituteId}/conversations/${conversationId}/archive`
  );

  return response.data;
};

// ==================================================
// PARTICIPANTS
// ==================================================

export const addParticipants = async (
  instituteId,
  conversationId,
  payload
) => {
  const response = await api.post(
    `/${instituteId}/conversations/${conversationId}/participants`,
    payload
  );

  return response.data;
};

export const removeParticipant = async (
  instituteId,
  conversationId,
  userId
) => {
  const response = await api.delete(
    `/${instituteId}/conversations/${conversationId}/participants/${userId}`
  );

  return response.data;
};

// ==================================================
// MESSAGES
// ==================================================

export const listMessages = async (
  instituteId,
  conversationId,
  params = {}
) => {
  const response = await api.get(
    `/${instituteId}/conversations/${conversationId}/messages`,
    { params }
  );

  return response.data;
};

export const sendMessage = async (
  instituteId,
  conversationId,
  payload
) => {
  const response = await api.post(
    `/${instituteId}/conversations/${conversationId}/messages`,
    payload
  );

  return response.data;
};

export const editMessage = async (
  instituteId,
  conversationId,
  messageId,
  payload
) => {
  const response = await api.patch(
    `/${instituteId}/conversations/${conversationId}/messages/${messageId}`,
    payload
  );

  return response.data;
};

export const deleteMessage = async (
  instituteId,
  conversationId,
  messageId
) => {
  const response = await api.delete(
    `/${instituteId}/conversations/${conversationId}/messages/${messageId}`
  );

  return response.data;
};

// ==================================================
// READ RECEIPTS
// ==================================================

export const markConversationRead = async (
  instituteId,
  conversationId,
  payload = {}
) => {
  const response = await api.post(
    `/${instituteId}/conversations/${conversationId}/read`,
    payload
  );

  return response.data;
};

// ==================================================
// DEFAULT EXPORT
// ==================================================

const chatService = {
  listConversations,
  getConversationById,
  createDirectConversation,
  createGroupConversation,
  updateConversation,
  archiveConversation,
  addParticipants,
  removeParticipant,
  listMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  markConversationRead,
};

export default chatService;
