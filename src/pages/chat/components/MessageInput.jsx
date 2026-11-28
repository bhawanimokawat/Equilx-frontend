
import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Paperclip,
  Smile,
  Loader2,
  X,
} from "lucide-react";

const MAX_MESSAGE_LENGTH = 5000;

const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😊", "😉",
  "😭", "😎", "🤔", "😅", "🔥", "❤️",
  "👍", "👎", "👏", "🙏", "🎉", "💯",
  "✨", "💪", "🙌", "😴", "🤝", "🚀",
];

const MessageInput = ({
  onSend,
  onAttachment,
  disabled = false,
  sending = false,
  placeholder = "Write a message...",
}) => {
  const [message, setMessage] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);

  const textareaRef = useRef(null);
  const emojiRef = useRef(null);

  const canSend =
    message.trim().length > 0 &&
    !disabled &&
    !sending;

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(
      textarea.scrollHeight,
      128
    )}px`;
  }, [message]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        emojiRef.current &&
        !emojiRef.current.contains(event.target)
      ) {
        setEmojiOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  const handleSend = async () => {
    const content = message.trim();

    if (!content || disabled || sending) return;

    try {
      await onSend?.(content);
      setMessage("");
      setEmojiOpen(false);

      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
        textareaRef.current.focus();
      }
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const insertEmoji = (emoji) => {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? message.length;
    const end = textarea?.selectionEnd ?? message.length;

    if (message.length + emoji.length > MAX_MESSAGE_LENGTH) {
      return;
    }

    const updatedMessage =
      message.slice(0, start) +
      emoji +
      message.slice(end);

    setMessage(updatedMessage);
    setEmojiOpen(false);

    requestAnimationFrame(() => {
      if (!textarea) return;

      textarea.focus();

      const cursor = start + emoji.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSend();
    }

    if (event.key === "Escape") {
      setEmojiOpen(false);
    }
  };

  const handleAttachment = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (onAttachment) {
      onAttachment(file);
    } else {
      console.warn(
        "Attachment upload callback is not connected yet."
      );
    }

    event.target.value = "";
  };

  return (
    <div className="w-full">
      <div className="relative">

        {/* Emoji Picker */}
        {emojiOpen && (
          <div
            ref={emojiRef}
            className="absolute bottom-full right-0 z-30 mb-3 w-64 rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] p-3 shadow-xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Choose an emoji
              </p>

              <button
                type="button"
                onClick={() => setEmojiOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-bg)]"
                aria-label="Close emoji picker"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  disabled={disabled || sending}
                  onClick={() => insertEmoji(emoji)}
                  className="flex h-9 items-center justify-center rounded-lg text-xl transition hover:bg-[var(--surface-bg)] disabled:opacity-40"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Composer */}
        <div
          className={`flex items-end gap-1.5 rounded-2xl border border-[var(--border-color)] bg-[var(--input-bg)] p-2 transition-all sm:gap-2 ${
            disabled
              ? "opacity-60"
              : "focus-within:border-[var(--primary-color)] focus-within:ring-2 focus-within:ring-[var(--primary-soft)]"
          }`}
        >
          {/* Attachment */}
          <label
            title={
              onAttachment
                ? "Attach file"
                : "Attachment upload is not connected"
            }
            className={`mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] ${
              disabled || !onAttachment
                ? "cursor-not-allowed opacity-40"
                : "cursor-pointer transition hover:bg-[var(--surface-bg)] hover:text-[var(--primary-color)]"
            }`}
          >
            <Paperclip size={19} />

            <input
              type="file"
              className="hidden"
              disabled={disabled || sending || !onAttachment}
              onChange={handleAttachment}
            />
          </label>

          {/* Text */}
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(event) => {
              setMessage(
                event.target.value.slice(0, MAX_MESSAGE_LENGTH)
              );
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || sending}
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            aria-label="Write a message"
            className="max-h-32 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-1 py-2.5 text-sm leading-5 text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] disabled:cursor-not-allowed"
          />

          <div className="mb-0.5 flex shrink-0 items-center gap-1">
            {message.length > 0 && (
              <span className="hidden text-[10px] tabular-nums text-[var(--text-muted)] sm:block">
                {message.length}/{MAX_MESSAGE_LENGTH}
              </span>
            )}

            {/* Emoji */}
            <button
              type="button"
              disabled={disabled || sending}
              onClick={() => setEmojiOpen((previous) => !previous)}
              aria-label="Add emoji"
              title="Add emoji"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition disabled:opacity-40 ${
                emojiOpen
                  ? "bg-[var(--primary-soft)] text-[var(--primary-color)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-bg)] hover:text-[var(--primary-color)]"
              }`}
            >
              <Smile size={19} />
            </button>

            {/* Send */}
            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Send message"
              title="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-color)] text-white shadow-sm transition hover:brightness-95 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {sending ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between px-1">
        {message.length > 0 && (
          <p className="ml-auto text-[10px] text-[var(--text-muted)] sm:hidden">
            {message.length}/{MAX_MESSAGE_LENGTH}
          </p>
        )}
      </div>
    </div>
  );
};

export default MessageInput;
