
import React, { useState, useEffect, useRef } from "react";
import {
  MoreVertical,
  Pencil,
  Trash2,
  Check,
  CheckCheck,
  Clock,
  UserRound,
} from "lucide-react";

const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
};

const MessageBubble = ({
  message,
  currentUserId,
  onEdit,
  onDelete,
  showSender = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const senderId =
    message?.senderId || message?.sender?.id;

  const isOwnMessage =
    senderId != null &&
    currentUserId != null &&
    String(senderId) === String(currentUserId);

  const isDeleted =
    message?.status === "DELETED" ||
    Boolean(message?.deletedAt);

  const isEdited =
    message?.status === "EDITED" ||
    Boolean(message?.isEdited);

  const senderName =
    message?.sender?.profile?.name ||
    message?.sender?.name ||
    message?.senderName ||
    message?.sender?.email ||
    "Member";

  const senderAvatar =
    message?.sender?.profile?.avatarUrl ||
    message?.sender?.avatarUrl ||
    message?.sender?.profile?.imageUrl ||
    null;

  const content = isDeleted
    ? "This message was deleted"
    : message?.content || "";

  const createdAt = message?.createdAt
    ? new Date(message.createdAt)
    : null;

  const time =
    createdAt && !Number.isNaN(createdAt.getTime())
      ? createdAt.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

  const canEdit =
    isOwnMessage &&
    !isDeleted &&
    typeof onEdit === "function";

  const canDelete =
    isOwnMessage &&
    !isDeleted &&
    typeof onDelete === "function";

  const hasActions = canEdit || canDelete;

  // Do not use message.status here:
  // EDITED and DELETED are message states, not delivery states.
  const deliveryStatus = message?.deliveryStatus;

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsideClick = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const initials = getInitials(senderName);

  return (
    <div
      className={`group flex w-full min-w-0 ${
        isOwnMessage ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`flex min-w-0 max-w-[92%] gap-2 sm:max-w-[80%] lg:max-w-[72%] ${
          isOwnMessage ? "flex-row-reverse" : "flex-row"
        }`}
      >
        {/* Group Sender Avatar */}
        {showSender && !isOwnMessage && (
          <div className="mt-5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary-soft)] text-xs font-semibold text-[var(--primary-color)]">
            {senderAvatar ? (
              <img
                src={senderAvatar}
                alt={senderName}
                className="h-full w-full object-cover"
              />
            ) : (
              initials || <UserRound size={16} />
            )}
          </div>
        )}

        <div
          className={`relative flex min-w-0 flex-col ${
            isOwnMessage ? "items-end" : "items-start"
          }`}
        >
          {/* Group Sender Name */}
          {showSender && !isOwnMessage && (
            <p className="mb-1 ml-1 max-w-full truncate text-xs font-semibold text-[var(--primary-color)]">
              {senderName}
            </p>
          )}

          {/* Message Bubble */}
          <div
            className={`relative min-w-0 rounded-2xl px-4 py-3 shadow-sm ${
              isOwnMessage
                ? "rounded-br-sm bg-[var(--primary-color)] text-white"
                : "rounded-bl-sm border border-[var(--border-color)] bg-[var(--card-bg)] text-[var(--text-primary)]"
            }`}
          >
            <p
              className={`whitespace-pre-wrap break-words text-sm leading-6 ${
                isDeleted ? "italic opacity-70" : ""
              }`}
            >
              {content}
            </p>

            {/* Message Metadata */}
            <div
              className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] ${
                isOwnMessage
                  ? "text-white/75"
                  : "text-[var(--text-muted)]"
              }`}
            >
              {isEdited && !isDeleted && (
                <span className="italic">Edited</span>
              )}

              {time && <span>{time}</span>}

              {isOwnMessage && (
                <>
                  {deliveryStatus === "PROCESSING" ? (
                    <Clock size={13} />
                  ) : deliveryStatus === "SENT" ||
                    deliveryStatus === "DELIVERED" ||
                    deliveryStatus === "READ" ||
                    message?.isRead === true ? (
                    <CheckCheck size={14} />
                  ) : (
                    <Check size={14} />
                  )}
                </>
              )}
            </div>

            {/* Message Actions */}
            {hasActions && (
              <div
                ref={menuRef}
                className={`absolute top-1 z-20 ${
                  isOwnMessage ? "-left-9" : "-right-9"
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setMenuOpen((previous) => !previous)
                  }
                  className="rounded-lg border border-[var(--border-color)] bg-[var(--card-bg)] p-1.5 text-[var(--text-muted)] opacity-100 shadow-sm transition hover:bg-[var(--surface-bg)] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                  aria-label="Message options"
                  aria-expanded={menuOpen}
                >
                  <MoreVertical size={16} />
                </button>

                {menuOpen && (
                  <div
                    className={`absolute top-8 z-30 w-40 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--card-bg)] py-1 shadow-xl ${
                      isOwnMessage ? "left-0" : "right-0"
                    }`}
                  >
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onEdit(message);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-[var(--text-primary)] transition hover:bg-[var(--surface-bg)]"
                      >
                        <Pencil size={14} />
                        Edit message
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onDelete(message);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-xs text-red-500 transition hover:bg-[var(--surface-bg)]"
                      >
                        <Trash2 size={14} />
                        Delete message
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
