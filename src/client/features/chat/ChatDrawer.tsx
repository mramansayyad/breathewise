import React, { useState, useRef, useEffect } from "react";
import type { UserContext, ChatTurn } from "@shared/types.js";
import { Button } from "../../components/Button.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./ChatDrawer.module.css";

const SUGGESTED_QUESTIONS = [
  {
    id: "q-best-window",
    question: "When is the safest time for outdoor errands today?",
    questionHi: "आज बाहर जाने के लिए सबसे सुरक्षित समय कौन सा है?",
  },
  {
    id: "q-purifier-optimal",
    question: "How should I run my bedroom purifier tonight?",
    questionHi: "आज रात बेडरूम प्यूरीफायर को कैसे चलाना चाहिए?",
  },
  {
    id: "q-child-safety",
    question: "Is it safe for my child to play outdoors this morning?",
    questionHi: "क्या आज सुबह बच्चे को बाहर खेलने भेजना सुरक्षित है?",
  },
  {
    id: "q-mask-guidance",
    question: "Which mask should our family wear today?",
    questionHi: "आज हमारे परिवार को कौन सा मास्क पहनना चाहिए?",
  },
  {
    id: "q-metro-impact",
    question: "How much exposure and emissions do I save by taking the metro?",
    questionHi: "मेट्रो से यात्रा करने पर कितना प्रदूषण और उत्सर्जन कम होगा?",
  },
  {
    id: "q-inversion-myth",
    question: "Why is air pollution worse in the morning during winter?",
    questionHi: "सर्दियों में सुबह के समय वायु प्रदूषण अधिक क्यों होता है?",
  },
];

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
      setMessages([
        ...newHistory,
        {
          role: "assistant",
          content:
            language === "hi"
              ? "क्षमा करें, प्रतिक्रिया प्राप्त करने में असमर्थ। कृपया पुनः प्रयास करें।"
              : "Unable to complete response. Please verify network connection and retry.",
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
