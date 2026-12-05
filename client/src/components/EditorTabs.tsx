import { FileCode2, X } from "lucide-react";
import type { FileEntry } from "../api";

type Props = {
  paths: string[];
  activePath: string;
  files: FileEntry[];
  selectFile: (file: FileEntry) => Promise<void>;
  closeFile: (path: string) => Promise<void>;
};

export default function EditorTabs({ paths, activePath, files, selectFile, closeFile }: Props) {
  return (
    <div className="editor-tabs" aria-label="Open files">
      {paths.map((path) => {
        const file = files.find((entry) => entry.path === path);
        if (!file) return null;
        return (
          <div className={`editor-tab${path === activePath ? " active" : ""}`} key={path}>
            <button className="editor-tab-select" onClick={() => void selectFile(file)} aria-pressed={path === activePath} title={path}>
              <FileCode2 size={15} />
              <span>{path.split("/").pop()}</span>
            </button>
            <button className="editor-tab-close" onClick={() => void closeFile(path)} aria-label={`Close ${path}`} title={`Close ${path}`}>
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
