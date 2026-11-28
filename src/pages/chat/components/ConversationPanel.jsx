
import React from "react";
import { MessageCircle, MessagesSquare } from "lucide-react";

import ChatHeader from "./ChatHeader";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";

import {
  getConversationDisplayName,
} from "../../../services/chat/chatUtils";

const ConversationPanel = ({
  conversation,
  messages = [],
  currentUserId,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onBack,
  loading = false,
  sending = false,
  messagesError = "",
  onRetryMessages,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
}) => {
  // Empty conversation state
  if (!conversation) {
    return (
      <section className="flex h-full min-h-[400px] min-w-0 flex-1 flex-col items-center justify-center bg-[var(--page-bg)] px-5 text-center">

        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl border border-[var(--border-color)] bg-[var(--card-bg)] text-[var(--primary-color)] shadow-sm">
          <MessagesSquare size={34} strokeWidth={1.7} />
        </div>

        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          Welcome to Equilx Chat
        </h2>

        <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-muted)]">
          Select a conversation from your inbox to start messaging with your institute members.
        </p>

        <div className="mt-5 flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--card-bg)] px-4 py-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Your messaging workspace
          </span>
        </div>
      </section>
    );
  }

  const isGroup = conversation.type === "GROUP";

  const title = getConversationDisplayName(
    conversation,
    currentUserId
  );

  const participantCount =
    conversation.participants?.length ||
    conversation.participantCount ||
    0;

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--page-bg)]">

      {/* Conversation Header */}
      <div className="z-10 shrink-0">
        <ChatHeader
          title={title}
          conversation={conversation}
          conversationType={conversation.type}
          participantCount={participantCount}
          onBack={onBack}
          showSearch={false}
          showSidebarToggle={false}
        />
      </div>

      {/* Messages Workspace */}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">

        {/* Subtle background */}
        <div className="pointer-events-none absolute inset-0 bg-[var(--page-bg)]" />

        {/* Message List */}
        <div className="relative z-[1] flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <MessageList
            messages={messages}
            currentUserId={currentUserId}
            loading={loading}
            error={messagesError}
            onRetry={onRetryMessages}
            onLoadMore={onLoadMore}
            hasMore={hasMore}
            loadingMore={loadingMore}
            onEditMessage={onEditMessage}
            onDeleteMessage={onDeleteMessage}
            showSender={isGroup}
          />
        </div>
      </div>

      {/* Message Composer */}
      <div className="relative z-10 shrink-0 border-t border-[var(--border-color)] bg-[var(--card-bg)] px-3 py-3 sm:px-5 sm:py-4">
        <div className="mx-auto w-full max-w-5xl">
          <MessageInput
            onSend={onSendMessage}
            sending={sending}
            disabled={loading || !conversation}
          />

          <p className="mt-2 hidden text-center text-[10px] text-[var(--text-muted)] sm:block">
            Press Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </div>

    </section>
  );
};

export default ConversationPanel;
