
import React, { useMemo } from "react";
import {
  MessageCircle,
  Plus,
  Search,
  Users,
  Archive,
  LayoutGrid,
  UserRound,
  X,
  Loader2,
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

const ChatSidebar = ({
  conversations = [],
  loading = false,
  activeFilter = "all",
  onFilterChange,
  onNewConversation,
  onClose,
  canCreateConversation = true,
  searchQuery = "",
  onSearchChange,
  selectedConversationId,
  onSelectConversation,
  currentUserId,
}) => {
  const filters = [
    { id: "all", label: "All", icon: LayoutGrid },
    { id: "groups", label: "Groups", icon: Users },
    { id: "archived", label: "Archived", icon: Archive },
  ];

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return conversations.filter((conversation) => {
      const isArchived = conversation.status === "ARCHIVED";
      const isGroup = conversation.type === "GROUP";

      if (activeFilter === "groups" && !isGroup) {
        return false;
      }

      if (activeFilter === "archived" && !isArchived) {
        return false;
      }

      if (activeFilter !== "archived" && isArchived) {
        return false;
      }

      if (query) {
        const name = getConversationDisplayName(
          conversation,
          currentUserId
        );

        const lastMessage = getLastMessage(conversation);

        const preview = lastMessage
          ? getMessagePreview(lastMessage)
          : "";

        const searchableText = [
          name,
          conversation.title,
          conversation.type,
          preview,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchableText.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [
    conversations,
    activeFilter,
    searchQuery,
    currentUserId,
  ]);

  const handleConversationSelect = (conversation) => {
    onSelectConversation?.(conversation);
    onClose?.();
  };

  const getAvatar = (conversation, displayName, isGroup) => {
    const avatar =
      conversation.avatar ||
      conversation.profileImage ||
      null;

    if (avatar) {
      return (
        <img
          src={avatar}
          alt={displayName}
          className="h-full w-full object-cover"
        />
      );
    }

    if (isGroup) {
      return <Users size={21} />;
    }

    return getInitials(displayName) || <UserRound size={20} />;
  };

  const getUnreadCount = (conversation) => {
    return Number(conversation.unreadCount || 0);
  };

  return (
    <aside className="flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden border-r border-[var(--border-color)] bg-[var(--card-bg)]">

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-4 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
            Messages
          </h2>

          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            {conversations.length} conversations
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversations"
            className="rounded-lg p-2 text-[var(--text-muted)] transition hover:bg-[var(--surface-bg)] lg:hidden"
          >
            <X size={19} />
          </button>
        )}
      </div>

      {/* Search */}
      <div className="shrink-0 px-4 pb-3 sm:px-5">
        <div className="relative">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />

          <input
            type="search"
            value={searchQuery}
            onChange={(event) =>
              onSearchChange?.(event.target.value)
            }
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-bg)] py-2.5 pl-10 pr-3 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--primary-color)] focus:ring-2 focus:ring-[var(--primary-color)]/10"
          />
        </div>
      </div>

      {/* New Conversation */}
      {canCreateConversation && (
        <div className="shrink-0 px-4 pb-3 sm:px-5">
          <button
            type="button"
            onClick={onNewConversation}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary-color)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-95 active:scale-[0.99]"
          >
            <Plus size={19} />
            New Conversation
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="shrink-0 px-4 pb-3 sm:px-5">
        <div className="flex items-center gap-2">
          {filters.map((filter) => {
            const Icon = filter.icon;
            const isActive = activeFilter === filter.id;

            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => onFilterChange?.(filter.id)}
                aria-pressed={isActive}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? "border-[var(--primary-soft)] bg-[var(--primary-soft)] text-[var(--primary-color)]"
                    : "border-transparent bg-[var(--surface-bg)] text-[var(--text-secondary)] hover:border-[var(--border-color)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={15} />
                <span>{filter.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation Count */}
      <div className="flex shrink-0 items-center justify-between border-t border-[var(--border-color)] px-4 py-3 sm:px-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          {activeFilter === "groups"
            ? "Group conversations"
            : activeFilter === "archived"
              ? "Archived conversations"
              : "All conversations"}
        </p>

        <span className="rounded-full bg-[var(--surface-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
          {filteredConversations.length}
        </span>
      </div>

      {/* Conversation List */}
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 sm:px-3">

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-[var(--text-muted)]">
            <Loader2 size={24} className="animate-spin" />
            <p className="text-xs">Loading conversations...</p>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center px-5 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
              <MessageCircle size={23} />
            </div>

            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {searchQuery.trim()
                ? "No matching conversations"
                : "No conversations found"}
            </p>

            <p className="mt-1 max-w-[220px] text-xs leading-5 text-[var(--text-muted)]">
              {searchQuery.trim()
                ? "Try searching with another name or message."
                : activeFilter === "archived"
                  ? "Archived conversations will appear here."
                  : activeFilter === "groups"
                    ? "Your group conversations will appear here."
                    : "Start a conversation with your institute members."}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredConversations.map((conversation) => {
              const isSelected =
                String(selectedConversationId) ===
                String(conversation.id);

              const isGroup = conversation.type === "GROUP";

              const displayName = getConversationDisplayName(
                conversation,
                currentUserId
              );

              const lastMessage = getLastMessage(conversation);

              const preview = lastMessage
                ? getMessagePreview(lastMessage)
                : "Start a conversation";

              const isOwnMessage =
                String(
                  lastMessage?.senderId ||
                  lastMessage?.sender?.id ||
                  ""
                ) === String(currentUserId);

              const unreadCount = getUnreadCount(conversation);

              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() =>
                    handleConversationSelect(conversation)
                  }
                  aria-pressed={isSelected}
                  className={`group flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-[var(--primary-color)]/15 bg-[var(--primary-soft)]"
                      : "border-transparent hover:bg-[var(--surface-bg)]"
                  }`}
                >
                  {/* Avatar */}
                  <div
                    className={`relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ${
                      isSelected
                        ? "bg-[var(--primary-color)] text-white"
                        : "bg-[var(--surface-bg)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {getAvatar(
                      conversation,
                      displayName,
                      isGroup
                    )}
                  </div>

                  {/* Conversation Details */}
                  <div className="min-w-0 flex-1">

                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {displayName}
                      </h3>

                      <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                        {lastMessage?.createdAt
                          ? formatConversationDate(
                              lastMessage.createdAt
                            )
                          : ""}
                      </span>
                    </div>

                    <div className="mt-1 flex min-w-0 items-center justify-between gap-2">
                      <p className="min-w-0 flex-1 truncate text-xs text-[var(--text-muted)]">
                        {isOwnMessage ? "You: " : ""}
                        {preview}
                      </p>

                      {unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--primary-color)] px-1.5 text-[10px] font-bold text-white">
                          {unreadCount > 99
                            ? "99+"
                            : unreadCount}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="text-[10px] text-[var(--text-muted)]">
                        {isGroup ? "Group conversation" : "Direct conversation"}
                      </span>

                      {conversation.status === "ARCHIVED" && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          · Archived
                        </span>
                      )}
                    </div>

                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};

export default ChatSidebar;
