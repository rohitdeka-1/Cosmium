import { useLayoutEffect, useRef, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { ArrowLeft, CircleHelp, Send, Sparkles } from "lucide-react";
import type { Message } from "../api";
import { Spinner } from "./Shared";
import ChatResponse from "./ChatResponse";
type Props = {
  setHelpOpen: Dispatch<SetStateAction<boolean>>;
  messages: Message[];
  asking: boolean;
  ask: (e: FormEvent) => Promise<void>;
  helpText: string;
  setHelpText: Dispatch<SetStateAction<string>>;
};

export default function HelpDrawer({
  setHelpOpen,
  messages,
  asking,
  ask,
  helpText,
  setHelpText,
}: Props) {
  const messagesRef = useRef<HTMLDivElement>(null);
  const followMessages = useRef(true);
  useLayoutEffect(() => {
    const container = messagesRef.current;
    if (container && followMessages.current) container.scrollTop = container.scrollHeight;
  }, [messages, asking]);
  return (
      <aside className="help-drawer" aria-label="Learning companion chat">
        <div className="drawer-header">
          <div>
            <span className="drawer-icon">
              <Sparkles size={18} />
            </span>
            <div>
              <h2>Your learning companion</h2>
              <p>Here when you need a hand</p>
            </div>
          </div>
          <button
            className="help-back"
            onClick={() => setHelpOpen(false)}
            aria-label="Back to learning path"
            title="Back to learning path"
          >
            <ArrowLeft size={16} /> <span>Learning path</span>
          </button>
        </div>
        <div className="chat-messages" ref={messagesRef} onScroll={(event) => {
          const container = event.currentTarget;
          followMessages.current = container.scrollHeight - container.scrollTop - container.clientHeight < 48;
        }}>
        {messages.length === 0 && <div className="drawer-intro">
          <span>✳</span>
          <h3>Let’s figure it out together.</h3>
          <p>
            Tell me where you’re stuck. I’ll take a look at your current step
            and code, and help you find your way.
          </p>
        </div>}
          {messages.map((m) => (
            <div
              className={`chat-message ${m.role === "USER" ? "user-message" : "assistant-message"}`}
              key={m.id}
            >
              <span>{m.role === "USER" ? "YOU" : "COSMIUM"}</span>
              {m.role === "USER" ? (
                <p>{m.content}</p>
              ) : m.content ? (
                <ChatResponse content={m.content} />
              ) : asking ? (
                <p className="chat-thinking">Thinking...</p>
              ) : null}
            </div>
          ))}
        </div>
        <form className="chat-form" onSubmit={ask}>
          <label htmlFor="help-question">WHAT’S ON YOUR MIND?</label>
          <div>
            <textarea
              id="help-question"
              value={helpText}
              onChange={(e) => setHelpText(e.target.value)}
              placeholder="I’m not sure how to..."
            />
            <button
              disabled={asking || !helpText.trim()}
              aria-label="Send question"
            >
              {asking ? <Spinner /> : <Send size={17} />}
            </button>
          </div>
          <p>
            <CircleHelp size={13} /> Your current step and saved code are shared
            for context.
          </p>
        </form>
      </aside>
  );
}
