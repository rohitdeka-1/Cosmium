import { useEffect, useRef, useState } from "react";
import { Compartment, EditorState, Transaction } from "@codemirror/state";
import { EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { HighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import { searchKeymap } from "@codemirror/search";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { json } from "@codemirror/lang-json";

type Props = { path: string; value: string; onChange: (value: string) => void; onAskSelection: (path: string, code: string) => void; wordWrap: boolean; onToggleWordWrap: () => void };

const editorHighlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.modifier], color: "#c99ddc" },
  { tag: [tags.string, tags.special(tags.string)], color: "#d5ad88" },
  { tag: [tags.comment, tags.docComment], color: "#91a68a" },
  { tag: [tags.number, tags.bool, tags.null], color: "#b3d4a5" },
  { tag: [tags.typeName, tags.className], color: "#8ccfc9" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "#a9bff0" },
  { tag: [tags.variableName, tags.propertyName], color: "#d9dce7" },
  { tag: [tags.operator, tags.punctuation], color: "#bfc2ce" },
  { tag: tags.invalid, color: "#ff9393" },
]);

function languageFor(path: string) {
  const extension = path.split(".").pop()?.toLowerCase();
  switch (extension) {
    case "ts": case "tsx": return javascript({ typescript: true, jsx: extension === "tsx" });
    case "js": case "jsx": case "mjs": case "cjs": return javascript({ jsx: extension === "jsx" });
    case "py": return python();
    case "html": return html();
    case "css": return css();
    case "json": return json();
    default: return [];
  }
}

export default function CodeEditor({ path, value, onChange, onAskSelection, wordWrap, onToggleWordWrap }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const wrapping = useRef(new Compartment());
  const onToggleWordWrapRef = useRef(onToggleWordWrap);
  onToggleWordWrapRef.current = onToggleWordWrap;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [cursor, setCursor] = useState({ line: 1, column: 1 });
  const [selected, setSelected] = useState("");

  useEffect(() => {
    if (!container.current) return;
    const view = new EditorView({
      parent: container.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          EditorState.allowMultipleSelections.of(true),
          EditorState.tabSize.of(2),
          EditorView.contentAttributes.of({ "aria-label": `Edit ${path}`, spellcheck: "false" }),
          lineNumbers(), highlightActiveLine(), highlightActiveLineGutter(),
          history(), closeBrackets(), indentOnInput(), syntaxHighlighting(editorHighlight),
          languageFor(path),
          wrapping.current.of(wordWrap ? EditorView.lineWrapping : []),
          keymap.of([{ key: "Alt-z", run: () => { onToggleWordWrapRef.current(); return true; } }, ...closeBracketsKeymap, ...searchKeymap, ...historyKeymap, indentWithTab, ...defaultKeymap]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && !update.transactions.some((transaction) => transaction.annotation(Transaction.remote))) {
              onChangeRef.current(update.state.doc.toString());
            }
            if (update.selectionSet || update.docChanged) {
              const selection = update.state.selection.main;
              setSelected(selection.empty ? "" : update.state.sliceDoc(selection.from, selection.to));
              const position = update.state.selection.main.head;
              const line = update.state.doc.lineAt(position);
              setCursor({ line: line.number, column: position - line.from + 1 });
            }
          }),
        ],
      }),
    });
    editor.current = view;
    return () => { editor.current = null; view.destroy(); };
    // Each editor is mounted for one file; value changes are synchronized below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    editor.current?.dispatch({ effects: wrapping.current.reconfigure(wordWrap ? EditorView.lineWrapping : []) });
  }, [wordWrap, path]);

  useEffect(() => {
    const view = editor.current;
    if (view && view.state.doc.toString() !== value) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value }, annotations: [Transaction.remote.of(true), Transaction.addToHistory.of(false)] });
    }
  }, [value]);

  const language = path.split(".").pop()?.toLowerCase() || "text";
  return (
    <>
      <div className="code-editor-area">
        <div className="code-editor" ref={container} />
        {selected && <button type="button" className="ask-selection" onMouseDown={(event) => event.preventDefault()} onClick={() => onAskSelection(path, selected)}>✳ Ask about selection</button>}
      </div>
      <div className="editor-status">
        <span>✳ &nbsp; COSMIUM WORKSPACE</span>
        <div><span>Ln {cursor.line}, Col {cursor.column}</span><span>Spaces: 2</span><button type="button" className="editor-wrap-toggle" onClick={onToggleWordWrap} aria-pressed={wordWrap} title="Toggle word wrap (Alt+Z)">Wrap: {wordWrap ? "On" : "Off"}</button><span>UTF-8</span><span>{language.toUpperCase()}</span></div>
      </div>
    </>
  );
}
