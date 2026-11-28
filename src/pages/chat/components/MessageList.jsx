
import React, {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  MessageCircle,
  Loader2,
  AlertCircle,
  ArrowDown,
  RefreshCw,
} from "lucide-react";

import MessageBubble from "./MessageBubble";

const BOTTOM_THRESHOLD = 120;

const MessageList = ({
  messages = [],
  currentUserId,
  loading = false,
  error = "",
  onRetry,
  onLoadMore,
  hasMore = false,
  loadingMore = false,
  onEditMessage,
  onDeleteMessage,
  showSender = false,
}) => {
  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);

  const previousMessagesRef = useRef({
    firstId: null,
    lastId: null,
    length: 0,
  });

  const previousScrollHeightRef = useRef(0);
  const previousScrollTopRef = useRef(0);
  const isNearBottomRef = useRef(true);
  const initialScrollDoneRef = useRef(false);

  const [showNewMessages, setShowNewMessages] = useState(false);

  const firstMessage = messages[0];
  const lastMessage = messages[messages.length - 1];

  const getMessageId = (message) =>
    message?.id || message?.clientMessageId || null;

  const firstMessageId = getMessageId(firstMessage);
  const lastMessageId = getMessageId(lastMessage);

  const scrollToBottom = useCallback((behavior = "smooth") => {
    bottomRef.current?.scrollIntoView({
      behavior,
      block: "end",
    });

    isNearBottomRef.current = true;
    setShowNewMessages(false);
  }, []);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    const nearBottom = distanceFromBottom <= BOTTOM_THRESHOLD;

    isNearBottomRef.current = nearBottom;

    if (nearBottom) {
      setShowNewMessages(false);
    }
  }, []);

  // Preserve the viewport when older messages are prepended.
  useLayoutEffect(() => {
    const container = scrollContainerRef.current;

    if (!container || messages.length === 0) return;

    const previous = previousMessagesRef.current;

    const isFirstRender = !initialScrollDoneRef.current;

    const olderMessagesAdded =
      !isFirstRender &&
      firstMessageId !== previous.firstId &&
      lastMessageId === previous.lastId;

    const newestMessageChanged =
      !isFirstRender &&
      lastMessageId !== previous.lastId &&
      lastMessageId !== null;

    if (isFirstRender) {
      container.scrollTop = container.scrollHeight;
      initialScrollDoneRef.current = true;
      isNearBottomRef.current = true;
      setShowNewMessages(false);
    } else if (olderMessagesAdded) {
      const heightDifference =
        container.scrollHeight - previousScrollHeightRef.current;

      container.scrollTop =
        previousScrollTopRef.current + heightDifference;
    } else if (newestMessageChanged) {
      if (isNearBottomRef.current) {
        bottomRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });

        setShowNewMessages(false);
      } else {
        setShowNewMessages(true);
      }
    }

    previousMessagesRef.current = {
      firstId: firstMessageId,
      lastId: lastMessageId,
      length: messages.length,
    };

    previousScrollHeightRef.current = container.scrollHeight;
    previousScrollTopRef.current = container.scrollTop;
  }, [messages, firstMessageId, lastMessageId]);

  // Remember scroll position before loading older messages.
  const handleLoadMore = () => {
    const container = scrollContainerRef.current;

    if (!container || loadingMore || !onLoadMore) return;

    previousScrollHeightRef.current = container.scrollHeight;
    previousScrollTopRef.current = container.scrollTop;

    onLoadMore();
  };

  // Loading initial messages.
  if (loading && messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--primary-soft)]">
            <Loader2
              size={25}
              className="animate-spin text-[var(--primary-color)]"
            />
          </div>

          <p className="mt-3 text-sm font-medium text-[var(--text-secondary)]">
            Loading messages...
          </p>

          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Please wait a moment
          </p>
        </div>
      </div>
    );
  }

  // Initial loading error.
  if (error && messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500 dark:bg-red-950/30">
          <AlertCircle size={27} />
        </div>

        <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
          Couldn't load messages
        </h3>

        <p className="mt-2 max-w-xs text-sm text-[var(--text-muted)]">
          {error}
        </p>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--primary-color)] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-95"
          >
            <RefreshCw size={15} />
            Try again
          </button>
        )}
      </div>
    );
  }

  // Empty conversation.
  if (messages.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
          <MessageCircle size={30} />
        </div>

        <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
          No messages yet
        </h3>

        <p className="mt-2 max-w-xs text-sm leading-6 text-[var(--text-muted)]">
          This conversation is just getting started. Send a message to begin.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-smooth px-3 py-4 sm:px-5"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">

        {/* Load Older Messages */}
        {hasMore && (
          <div className="flex justify-center py-1">
            <button
              type="button"
              onClick={handleLoadMore}
              disabled={loadingMore || !onLoadMore}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--card-bg)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] shadow-sm transition hover:border-[var(--primary-color)] hover:text-[var(--primary-color)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                  />
                  Loading older messages...
                </>
              ) : (
                "Load older messages"
              )}
            </button>
          </div>
        )}

        {/* Existing Messages Error */}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
            <div className="flex min-w-0 items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>

            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 font-semibold underline"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Messages */}
        {messages.map((message, index) => (
          <MessageBubble
            key={
              getMessageId(message) ||
              `message-${index}`
            }
            message={message}
            currentUserId={currentUserId}
            onEdit={onEditMessage}
            onDelete={onDeleteMessage}
            showSender={showSender}
          />
        ))}

        {/* Bottom Anchor */}
        <div ref={bottomRef} className="h-px shrink-0" />
      </div>

      {/* New Messages Button */}
      {showNewMessages && (
        <button
          type="button"
          onClick={() => scrollToBottom("smooth")}
          className="sticky bottom-3 left-1/2 z-20 mx-auto -mt-12 flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--card-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--primary-color)] shadow-lg transition hover:scale-105"
        >
          <ArrowDown size={15} />
          New messages
        </button>
      )}
    </div>
  );
};

export default MessageList;
