
import React, { useState } from "react";
import { Send, Smile, Paperclip, Loader2 } from "lucide-react";

const MAX_MESSAGE_LENGTH = 5000;

const MessageComposer = ({
  onSend,
  disabled = false,
  sending = false,
  placeholder = "Type your message...",
}) => {
  const [content, setContent] = useState("");

  const handleSend = async () => {
    const trimmedContent = content.trim();

    if (!trimmedContent || disabled || sending) return;

    await onSend?.(trimmedContent);
    setContent("");
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const handleChange = (event) => {
    if (event.target.value.length <= MAX_MESSAGE_LENGTH) {
      setContent(event.target.value);
    }
  };

  const canSend = content.trim().length > 0 && !disabled && !sending;

  return (
    <div className="border-t border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950 sm:p-4">
      <div
        className={`flex items-end gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-2 transition focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-rose-100 dark:border-gray-700 dark:bg-gray-900 dark:focus-within:ring-rose-950 ${
          disabled ? "opacity-60" : ""
        }`}
      >
        <div className="flex items-center gap-1 pb-1">
          <button
            type="button"
            disabled={disabled || sending}
            title="Attachments coming soon"
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-200 hover:text-gray-700 disabled:cursor-not-allowed dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <Paperclip size={19} />
          </button>

          <button
            type="button"
            disabled={disabled || sending}
            title="Emoji coming soon"
            className="hidden rounded-lg p-2 text-gray-400 transition hover:bg-gray-200 hover:text-gray-700 disabled:cursor-not-allowed dark:hover:bg-gray-800 dark:hover:text-gray-200 sm:block"
          >
            <Smile size={19} />
          </button>
        </div>

        <textarea
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled || sending}
          placeholder={placeholder}
          rows={1}
          className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2.5 text-sm text-gray-800 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed dark:text-gray-100"
        />

        <div className="flex items-center gap-2 pb-1">
          {content.length > 0 && (
            <span className="hidden text-[10px] text-gray-400 sm:block">
              {content.length}/{MAX_MESSAGE_LENGTH}
            </span>
          )}

          <button
            type="button"
            onClick={handleSend}
            disabled={!canSend}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white shadow-sm transition hover:bg-rose-600 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none dark:disabled:bg-gray-700"
            title="Send message"
          >
            {sending ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
      </div>

      <p className="mt-2 hidden text-center text-[11px] text-gray-400 sm:block">
        Press Enter to send · Shift + Enter for a new line
      </p>
    </div>
  );
};

export default MessageComposer;
