
import React from "react";
import {
  MessageCircle,
  Users,
  UserRound,
} from "lucide-react";

import {
  getConversationDisplayName,
  getLastMessage,
  getMessagePreview,
  formatConversationDate,
} from "../../../services/chat/chatUtils";

const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
};

const ConversationList = ({
  conversations = [],
  activeConversationId,
  onSelectConversation,
  loading = false,
  currentUserId,
}) => {
  if (loading) {
    return (
      <div className="space-y-1 p-2 sm:p-3">
        {[1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="flex animate-pulse items-center gap-3 rounded-xl p-3"
          >
            <div className="h-11 w-11 shrink-0 rounded-full bg-[var(--surface-bg)]" />

            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-3 w-2/3 rounded bg-[var(--surface-bg)]" />
              <div className="h-3 w-full rounded bg-[var(--surface-bg)]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!conversations.length) {
    return (
      <div className="flex min-h-[240px] flex-col items-center justify-center px-5 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
          <MessageCircle size={25} />
        </div>

        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          No conversations yet
        </h3>

        <p className="mt-1 max-w-[220px] text-xs leading-5 text-[var(--text-muted)]">
          Your institute conversations will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-0 min-w-0 space-y-1 overflow-y-auto overscroll-contain p-2 sm:p-3">
      {conversations.map((conversation) => {
        const isActive =
          String(activeConversationId) === String(conversation.id);

        const isGroup = conversation.type === "GROUP";

        const name = getConversationDisplayName(
          conversation,
          currentUserId
        );

        const lastMessage = getLastMessage(conversation);

        const preview = lastMessage
          ? getMessagePreview(lastMessage)
          : "Start a conversation";

        const avatar =
          conversation.avatar ||
          conversation.profileImage ||
          null;

        const unreadCount = Number(conversation.unreadCount || 0);

        const isOwnMessage =
          String(
            lastMessage?.senderId ||
            lastMessage?.sender?.id ||
            ""
          ) === String(currentUserId);

        return (
          <button
            key={conversation.id}
            type="button"
            onClick={() => onSelectConversation?.(conversation)}
            aria-pressed={isActive}
            className={`group flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition ${
              isActive
                ? "border-[var(--primary-color)]/15 bg-[var(--primary-soft)]"
                : "border-transparent hover:bg-[var(--surface-bg)]"
            }`}
          >
            {/* Avatar */}
            <div
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ${
                isActive
                  ? "bg-[var(--primary-color)] text-white"
                  : "bg-[var(--surface-bg)] text-[var(--text-secondary)]"
              }`}
            >
              {avatar ? (
                <img
                  src={avatar}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              ) : isGroup ? (
                <Users size={20} />
              ) : (
                getInitials(name) || <UserRound size={20} />
              )}

              {/* Online indicator: only when actual presence is available */}
              {!isGroup && conversation.isOnline === true && (
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[var(--card-bg)] bg-emerald-500" />
              )}
            </div>

            {/* Conversation details */}
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex min-w-0 items-center justify-between gap-2">
                <h4 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {name}
                </h4>

                <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                  {lastMessage?.createdAt
                    ? formatConversationDate(lastMessage.createdAt)
                    : ""}
                </span>
              </div>

              <div className="flex min-w-0 items-center justify-between gap-2">
                <p className="min-w-0 flex-1 truncate text-xs text-[var(--text-muted)]">
                  {isOwnMessage && currentUserId
                    ? "You: "
                    : ""}
                  {preview}
                </p>

                {unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--primary-color)] px-1.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </div>

              <div className="mt-1">
                <span className="text-[10px] text-[var(--text-muted)]">
                  {isGroup ? "Group conversation" : "Direct conversation"}
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ConversationList;
