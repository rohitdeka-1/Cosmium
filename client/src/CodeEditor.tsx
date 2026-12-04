import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type UIEvent,
} from "react";

type Props = { path: string; value: string; onChange: (value: string) => void };

// Tokenize the visible text without inserting HTML into the document.
function highlight(source: string) {
  const token =
    /(\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|#[^\n]*|<!--(?:[\s\S]*?-->|[\s\S]*$)|(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(?:const|let|var|function|return|import|export|from|default|class|extends|new|if|else|for|while|async|await|try|catch|throw|interface|type|public|private|def|self|None|True|False|in|and|or|not|return|const|true|false|null|undefined)\b|\b\d+(?:\.\d+)?\b)/g;
  const output: React.ReactNode[] = [];
  let end = 0;
  let match: RegExpExecArray | null;
  while ((match = token.exec(source))) {
    if (match.index > end) output.push(source.slice(end, match.index));
    const value = match[0];
    const kind =
      value.startsWith("//") ||
      value.startsWith("/*") ||
      value.startsWith("#") ||
      value.startsWith("<!--")
        ? "comment"
        : /^["'`]/.test(value)
          ? "string"
          : /^\d/.test(value)
            ? "number"
            : "keyword";
    output.push(
      <span className={`code-${kind}`} key={match.index}>
        {value}
      </span>,
    );
    end = token.lastIndex;
  }
  output.push(source.slice(end));
  return output;
}

export default function CodeEditor({ path, value, onChange }: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLPreElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [selection, setSelection] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (selection !== null && input.current) {
      input.current.selectionStart = selection;
      input.current.selectionEnd = selection;
      setSelection(null);
      updateCursor();
    }
  }, [value, selection]);
  useLayoutEffect(() => {
    setCursor({ line: 1, column: 1 });
    if (input.current) {
      input.current.scrollTop = 0;
      input.current.scrollLeft = 0;
    }
    if (mirror.current) {
      mirror.current.scrollTop = 0;
      mirror.current.scrollLeft = 0;
    }
    if (gutter.current) gutter.current.scrollTop = 0;
  }, [path]);
  function updateCursor() {
    const element = input.current;
    if (!element) return;
    const before = element.value.slice(0, element.selectionStart).split("\n");
    setCursor({
      line: before.length,
      column: before[before.length - 1].length + 1,
    });
  }
  function scroll(e: UIEvent<HTMLTextAreaElement>) {
    if (mirror.current) {
      mirror.current.scrollTop = e.currentTarget.scrollTop;
      mirror.current.scrollLeft = e.currentTarget.scrollLeft;
    }
    if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
  }
  function keyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Tab" && e.key !== "Enter") return;
    const start = e.currentTarget.selectionStart,
      end = e.currentTarget.selectionEnd;
    if (e.key === "Tab") {
      if (e.shiftKey) return;
      e.preventDefault();
      onChange(value.slice(0, start) + "  " + value.slice(end));
      setSelection(start + 2);
    } else {
      const line = value.slice(0, start).split("\n").pop() || "";
      const indent = line.match(/^\s*/)?.[0] || "";
      if (!indent) return;
      e.preventDefault();
      onChange(value.slice(0, start) + "\n" + indent + value.slice(end));
      setSelection(start + indent.length + 1);
    }
  }
  const language = path.split(".").pop()?.toLowerCase() || "text";
  return (
    <>
      <div className="code-editor">
        <div className="code-gutter" ref={gutter} aria-hidden="true">
          {value.split("\n").map((_, i) => (
            <div
              key={i}
              className={i + 1 === cursor.line ? "current-line-number" : ""}
            >
              {i + 1}
            </div>
          ))}
        </div>
        <div className="code-input-wrap">
          <pre ref={mirror} className="code-highlight" aria-hidden="true">
            <code>
              {highlight(value)}
              {"\n"}
            </code>
          </pre>
          <textarea
            ref={input}
            className="code-input"
            aria-label={`Edit ${path}`}
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              updateCursor();
            }}
            onScroll={scroll}
            onKeyDown={keyDown}
            onClick={updateCursor}
            onKeyUp={updateCursor}
            onSelect={updateCursor}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
          />
        </div>
      </div>
      <div className="editor-status">
        <span>✳ &nbsp; COSMIUM WORKSPACE</span>
        <div>
          <span>
            Ln {cursor.line}, Col {cursor.column}
          </span>
          <span>Spaces: 2</span>
          <span>UTF-8</span>
          <span>{language.toUpperCase()}</span>
        </div>
      </div>
    </>
  );
}
