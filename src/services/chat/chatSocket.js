
import { io } from "socket.io-client";

let chatSocket = null;

// ==================================================
// SOCKET EVENTS
// ==================================================

export const CHAT_EVENTS = {
  JOIN_CONVERSATION: "chat:join",
  LEAVE_CONVERSATION: "chat:leave",

  SEND_MESSAGE: "message:send",
  NEW_MESSAGE: "message:new",

  EDIT_MESSAGE: "message:edit",
  MESSAGE_UPDATED: "message:updated",

  DELETE_MESSAGE: "message:delete",
  MESSAGE_DELETED: "message:deleted",

  TYPING_START: "typing:start",
  TYPING_STOP: "typing:stop",

  MARK_READ: "message:read",
  READ_UPDATE: "message:read_update",

  USER_ONLINE: "presence:online",
  USER_OFFLINE: "presence:offline",
  PRESENCE_SNAPSHOT: "presence:snapshot",

  ERROR: "chat:error",
};

// ==================================================
// CONNECT SOCKET
// ==================================================

export const connectChatSocket = (token) => {
  if (!token) {
    throw new Error("Authentication token is required for chat.");
  }

  if (chatSocket) {
    if (chatSocket.auth?.token !== token) {
      chatSocket.auth = { token };

      if (chatSocket.connected) {
        chatSocket.disconnect();
      }

      chatSocket.connect();
    }

    return chatSocket;
  }

  chatSocket = io(import.meta.env.VITE_SOCKET_URL, {
    auth: { token },
    autoConnect: false,
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  chatSocket.connect();

  return chatSocket;
};

// ==================================================
// GET SOCKET INSTANCE
// ==================================================

export const getChatSocket = () => chatSocket;

// ==================================================
// JOIN CONVERSATION
// ==================================================

export const joinConversation = (instituteId, conversationId) => {
  if (!chatSocket?.connected) return;

  chatSocket.emit(CHAT_EVENTS.JOIN_CONVERSATION, {
    instituteId,
    conversationId,
  });
};

// ==================================================
// LEAVE CONVERSATION
// ==================================================

export const leaveConversation = (instituteId, conversationId) => {
  if (!chatSocket?.connected) return;

  chatSocket.emit(CHAT_EVENTS.LEAVE_CONVERSATION, {
    instituteId,
    conversationId,
  });
};

// ==================================================
// DISCONNECT SOCKET
// ==================================================

export const disconnectChatSocket = () => {
  if (chatSocket) {
    chatSocket.disconnect();
    chatSocket = null;
  }
};

export default {
  connectChatSocket,
  getChatSocket,
  joinConversation,
  leaveConversation,
  disconnectChatSocket,
  CHAT_EVENTS,
};
