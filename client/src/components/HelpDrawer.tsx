import type { Dispatch, FormEvent, SetStateAction } from "react";
import { CircleHelp, Send, Sparkles, X } from "lucide-react";
import type { Message } from "../api";
import { Spinner } from "./Shared";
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
  return (
    <div className="drawer-backdrop" onClick={() => setHelpOpen(false)}>
      <aside className="help-drawer" onClick={(e) => e.stopPropagation()}>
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
            className="icon-btn"
            onClick={() => setHelpOpen(false)}
            aria-label="Close help"
          >
            <X size={19} />
          </button>
        </div>
        <div className="drawer-intro">
          <span>✳</span>
          <h3>Let’s figure it out together.</h3>
          <p>
            Tell me where you’re stuck. I’ll take a look at your current step
            and code, and help you find your way.
          </p>
        </div>
        <div className="chat-messages">
          {messages.map((m) => (
            <div
              className={`chat-message ${m.role === "USER" ? "user-message" : "assistant-message"}`}
              key={m.id}
            >
              <span>{m.role === "USER" ? "YOU" : "COSMIUM"}</span>
              <p>{m.content || (asking ? "Thinking..." : "")}</p>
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
    </div>
  );
}
