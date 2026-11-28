
import React from "react";
import {
  MessageCircle,
  Search,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  UserRound,
  Circle,
  ArrowLeft,
} from "lucide-react";

const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
};

const ChatHeader = ({
  title = "Messages",
  subtitle = "Connect with your institute members",
  conversation,
  conversationType,
  avatar,
  isOnline = false,
  participantCount = 0,
  search = "",
  onSearchChange,
  onToggleSidebar,
  onBack,
  onMoreOptions,
  sidebarOpen = true,
  showSearch = true,
  showSidebarToggle = true,
}) => {
  const type = conversation?.type || conversationType;
  const isGroup = type === "GROUP";

  const displayTitle =
    conversation?.title ||
    conversation?.name ||
    title;

  const displayAvatar =
    conversation?.avatar ||
    conversation?.profileImage ||
    avatar;

  const membersCount =
    conversation?.participants?.length ||
    participantCount;

  const displaySubtitle = conversation
    ? isGroup
      ? `${membersCount} members`
      : isOnline
        ? "Online"
        : "Direct conversation"
    : subtitle;

  const initials = getInitials(displayTitle);

  return (
    <header className="relative z-10 shrink-0 border-b border-[var(--border-color)] bg-[var(--card-bg)]">

      {/* Main Header */}
      <div className="flex min-h-[76px] items-center justify-between gap-3 px-3 py-3 sm:px-5">

        {/* Left Section */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">

          {/* Mobile Back */}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to conversations"
              className="inline-flex shrink-0 items-center justify-center rounded-xl p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-bg)] hover:text-[var(--primary-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-color)] lg:hidden"
            >
              <ArrowLeft size={20} />
            </button>
          )}

          {/* Desktop Sidebar Toggle */}
          {showSidebarToggle && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={
                sidebarOpen
                  ? "Close conversations panel"
                  : "Open conversations panel"
              }
              title={
                sidebarOpen
                  ? "Close conversations"
                  : "Open conversations"
              }
              className="hidden shrink-0 rounded-xl p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-bg)] hover:text-[var(--primary-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-color)] lg:inline-flex"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={19} />
              ) : (
                <PanelLeftOpen size={19} />
              )}
            </button>
          )}

          {/* Avatar */}
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--primary-soft)] text-sm font-bold text-[var(--primary-color)] sm:h-12 sm:w-12">

            {displayAvatar ? (
              <img
                src={displayAvatar}
                alt={displayTitle}
                className="h-full w-full object-cover"
              />
            ) : isGroup ? (
              <Users size={21} />
            ) : conversation ? (
              initials || <UserRound size={21} />
            ) : (
              <MessageCircle size={21} />
            )}

            {/* Online Indicator */}
            {!isGroup && conversation && isOnline && (
              <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[var(--card-bg)] bg-emerald-500" />
            )}
          </div>

          {/* Conversation Information */}
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)] sm:text-base">
              {displayTitle}
            </h2>

            <div className="mt-1 flex min-w-0 items-center gap-1.5">
              {conversation && !isGroup && isOnline && (
                <Circle
                  size={7}
                  className="shrink-0 fill-emerald-500 text-emerald-500"
                />
              )}

              {conversation && isGroup && (
                <Users
                  size={12}
                  className="shrink-0 text-[var(--text-muted)]"
                />
              )}

              <p className="truncate text-xs text-[var(--text-muted)]">
                {displaySubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1">

          {conversation && onMoreOptions && (
            <button
              type="button"
              onClick={onMoreOptions}
              aria-label="Conversation options"
              title="More options"
              className="rounded-xl p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-bg)] hover:text-[var(--primary-color)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary-color)]"
            >
              <MoreVertical size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Optional Search */}
      {showSearch && (
        <div className="px-3 pb-3 sm:px-5">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                onSearchChange?.(event.target.value)
              }
              placeholder="Search conversations..."
              aria-label="Search conversations"
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] outline-none transition placeholder:text-[var(--text-muted)] focus:border-[var(--primary-color)] focus:ring-2 focus:ring-[var(--primary-soft)]"
            />
          </div>
        </div>
      )}
    </header>
  );
};

export default ChatHeader;
