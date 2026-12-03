import type { KeyboardEvent, SubmitEvent } from "react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "../hooks/useAuth";
import { sendChatMessage } from "../services/chatApi";
import "./ChatPage.css";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

function ChatPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [useWebSearch, setUseWebSearch] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (isAuthLoading) {
    return <p className="chat-status">Checking your account...</p>;
  }

  if (!user) {
    return <p className="chat-status">Sign in to use the LEGO chat.</p>;
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();

    if (!message || isSending) {
      return;
    }

    setErrorMessage("");
    setInput("");
    setMessages((current) => [...current, { role: "user", text: message }]);
    setIsSending(true);

    try {
      const answer = await sendChatMessage({ message, useWebSearch });
      setMessages((current) => [
        ...current,
        { role: "assistant", text: answer },
      ]);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to send the message.",
      );
    } finally {
      setIsSending(false);
    }
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <section className="chat-page">
      <div className="chat-intro">
        <p className="eyebrow">LEGO assistant</p>
        <h2>Ask about LEGO</h2>
        <p>
          Ask questions about sets, themes, parts, rumors, or your collection.
        </p>
      </div>

      <section className="chat-panel">
        <div className="chat-messages" aria-live="polite">
          {messages.length === 0 ? (
            <p className="chat-empty">Your conversation will appear here.</p>
          ) : (
            messages.map((message, index) => (
              <div className={`chat-message chat-message--${message.role}`} key={`${message.role}-${index}`}>
                <strong>{message.role === "user" ? "You" : "Stud Finder"}</strong>
                {message.role === "assistant" ? (
                  <div className="chat-markdown">
                    <ReactMarkdown>{message.text}</ReactMarkdown>
                  </div>
                ) : (
                  <p>{message.text}</p>
                )}
              </div>
            ))
          )}
        </div>

        <form className="chat-form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="chat-message">Message</label>
          <textarea
            id="chat-message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Ask a LEGO question..."
            rows={2}
            disabled={isSending}
          />
          <div className="chat-form-footer">
            <div>
              <label className="chat-search-option">
                <input
                  type="checkbox"
                  checked={useWebSearch}
                  onChange={(event) => setUseWebSearch(event.target.checked)}
                />
                Search the web
              </label>
              <small className="chat-search-help">
                Enter to send · Shift+Enter for a new line
              </small>
            </div>
            <button className="button" type="submit" disabled={isSending || !input.trim()}>
              {isSending ? "Thinking..." : "Send"}
            </button>
          </div>
        </form>
      </section>

      {errorMessage && <p className="chat-error">{errorMessage}</p>}
    </section>
  );
}

export default ChatPage;
