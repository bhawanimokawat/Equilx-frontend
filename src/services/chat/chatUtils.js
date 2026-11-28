
import { v4 as uuidv4 } from "uuid";

// ==================================================
// GENERATE CLIENT MESSAGE ID
// ==================================================

export const generateClientMessageId = () => {
  return uuidv4();
};

// ==================================================
// FORMAT MESSAGE TIME
// ==================================================

export const formatMessageTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ==================================================
// FORMAT CONVERSATION DATE
// ==================================================

export const formatConversationDate = (date) => {
  if (!date) return "";

  const messageDate = new Date(date);

  if (Number.isNaN(messageDate.getTime())) return "";

  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  const isSameDay = (first, second) =>
    first.getDate() === second.getDate() &&
    first.getMonth() === second.getMonth() &&
    first.getFullYear() === second.getFullYear();

  if (isSameDay(messageDate, today)) {
    return formatMessageTime(messageDate);
  }

  if (isSameDay(messageDate, yesterday)) {
    return "Yesterday";
  }

  return messageDate.toLocaleDateString([], {
    day: "2-digit",
    month: "short",
    year:
      messageDate.getFullYear() === today.getFullYear()
        ? undefined
        : "numeric",
  });
};

// ==================================================
// GET CONVERSATION DISPLAY NAME
// ==================================================

export const getConversationDisplayName = (
  conversation,
  currentUserId
) => {
  if (!conversation) return "Conversation";

  if (conversation.type === "GROUP") {
    return conversation.title || "Group conversation";
  }

  const otherParticipant = conversation.participants?.find(
    (participant) => participant.userId !== currentUserId
  );

  return (
    otherParticipant?.user?.profile?.name ||
    otherParticipant?.user?.email ||
    "Unknown user"
  );
};

// ==================================================
// GET LAST MESSAGE
// ==================================================

export const getLastMessage = (conversation) => {
  return conversation?.messages?.[0] || null;
};

// ==================================================
// GET MESSAGE PREVIEW
// ==================================================

export const getMessagePreview = (message) => {
  if (!message) return "No messages yet";

  if (message.status === "DELETED") {
    return "This message was deleted";
  }

  return message.content || "Attachment";
};

// ==================================================
// CHECK MESSAGE OWNERSHIP
// ==================================================

export const isOwnMessage = (message, currentUserId) => {
  return message?.senderId === currentUserId;
};

// ==================================================
// CHECK VALID DATE
// ==================================================

export const isValidDate = (date) => {
  return Boolean(date) && !Number.isNaN(new Date(date).getTime());
};
