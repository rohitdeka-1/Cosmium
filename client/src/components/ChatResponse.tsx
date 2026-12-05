import { isValidElement, memo, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function CodeBlock({ children }: { children?: ReactNode }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children)
    ? children.props
    : undefined;
  const language = code?.className?.replace(/^language-/, "") || "code";

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(code?.children ?? "").replace(/\n$/, ""));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="chat-code-block">
      <div className="chat-code-header">
        <span>{language}</span>
        <button type="button" onClick={() => void copy()} aria-label={copyState === "copied" ? "Copied code" : "Copy code"}>
          {copyState === "copied" ? <Check size={13} /> : <Copy size={13} />}
          {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0} aria-label={`${language} code example`}>{children}</pre>
    </div>
  );
}

function ChatResponse({ content }: { content: string }) {
  return (
    <div className="chat-response">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ pre: ({ children }) => <CodeBlock>{children}</CodeBlock> }}>
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default memo(ChatResponse);
