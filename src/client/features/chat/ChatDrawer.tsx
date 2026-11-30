import React, { useState, useRef, useEffect } from "react";
import type { UserContext, ChatTurn } from "@shared/types.js";
import { SUGGESTED_QUESTIONS, getDeterministicAnswer } from "@shared/engine/chatFallback.js";
import { Button } from "../../components/Button.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./ChatDrawer.module.css";

export interface ChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: UserContext;
}

export function ChatDrawer({
  isOpen,
  onClose,
  context,
}: ChatDrawerProps): React.JSX.Element | null {
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const { language, t } = useI18n();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof messagesEndRef.current?.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    if (!isOpen) return;

    const handleMouseDown = (e: MouseEvent): void => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sendMessage = async (userMessage: string): Promise<void> => {
    const trimmed = userMessage.trim();
    if (!trimmed || isStreaming) return;

    const newHistory: ChatTurn[] = [...messages, { role: "user", content: trimmed }];
    setMessages(newHistory);
    setInputText("");
    setIsStreaming(true);

    let assistantContent = "";

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          message: trimmed,
          history: messages,
          context,
          language,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Chat request failed");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      // Initialize assistant bubble
      setMessages([...newHistory, { role: "assistant", content: "" }]);

      let doneReading = false;
      while (!doneReading) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (trimmedLine.startsWith("data:")) {
            const dataStr = trimmedLine.replace(/^data:\s*/, "");
            if (dataStr === "[DONE]") {
              doneReading = true;
              break;
            }
            try {
              const parsed = JSON.parse(dataStr) as { chunk?: string };
              if (parsed.chunk) {
                assistantContent += parsed.chunk;
                setMessages([...newHistory, { role: "assistant", content: assistantContent }]);
              }
            } catch {
              // Non-JSON chunk, append directly
              assistantContent += dataStr;
              setMessages([...newHistory, { role: "assistant", content: assistantContent }]);
            }
          }
        }
      }
    } catch {
      // Find matching question ID or provide deterministic answer based on context
      const matchedQ = SUGGESTED_QUESTIONS.find(
        (q) =>
          q.question.toLowerCase() === trimmed.toLowerCase() ||
          q.questionHi.toLowerCase() === trimmed.toLowerCase() ||
          trimmed.toLowerCase().includes(q.id)
      );
      const answer = getDeterministicAnswer(matchedQ?.id ?? "general", context, language);
      setMessages([
        ...newHistory,
        {
          role: "assistant",
          content: answer,
        },
      ]);
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className={styles.backdrop}>
      <div
        ref={drawerRef}
        className={styles.drawer}
        role="dialog"
        aria-label="Ask BreatheWise chat"
        aria-modal="true"
      >
        <div className={styles.header}>
          <div className={styles.title}>
            <span>💬</span>
            <span>{t("chat.title")}</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close chat"
          >
            ✕
          </button>
        </div>

        <div className={styles.body}>
          {/* 6 One-Tap Suggested Question Chips */}
          <div className={styles.suggestedSection}>
            <span className={styles.suggestedTitle}>{t("chat.suggested")}</span>
            <div className={styles.suggestedChips}>
              {SUGGESTED_QUESTIONS.map((sq) => {
                const qText = language === "hi" ? sq.questionHi : sq.question;
                return (
                  <button
                    key={sq.id}
                    type="button"
                    className={styles.chip}
                    onClick={() => sendMessage(sq.id)}
                    disabled={isStreaming}
                  >
                    {qText}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Messages */}
          <div className={styles.messagesList} role="log" aria-live="polite">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`${styles.messageBubble ?? ""} ${
                  m.role === "user" ? (styles.userMessage ?? "") : (styles.modelMessage ?? "")
                }`}
              >
                {m.content}
              </div>
            ))}
            {isStreaming && (
              <div className={styles.typingIndicator} aria-live="polite">
                {t("chat.streaming")}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <form
          className={styles.inputArea}
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(inputText);
          }}
        >
          <input
            type="text"
            className={styles.inputField}
            placeholder={t("chat.placeholder")}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isStreaming}
            aria-label="Chat query input"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={isStreaming || !inputText.trim()}
          >
            {t("chat.send")}
          </Button>
        </form>
      </div>
    </div>
  );
}
