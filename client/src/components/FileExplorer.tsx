import type { Dispatch, SetStateAction } from "react";
import { ChevronDown, FileCode2, Folder, Plus } from "lucide-react";
import { api, type FileEntry, type Project } from "../api";
import { getError } from "./Shared";
type Props = {
  project: Project;
  token: string;
  files: FileEntry[];
  setFiles: Dispatch<SetStateAction<FileEntry[]>>;
  setError: Dispatch<SetStateAction<string>>;
  activePath: string;
  selectFile: (file: FileEntry) => Promise<void>;
};
export default function FileExplorer({
  project,
  token,
  files,
  setFiles,
  setError,
  activePath,
  selectFile,
}: Props) {
  return (
    <section className="explorer">
      <div className="explorer-heading">
        EXPLORER{" "}
        <button
          className="icon-btn"
          onClick={async () => {
            const path = window.prompt(
              "New file path (for example src/example.ts)",
            );
            if (!path) return;
            try {
              const file = await api<FileEntry>(
                `/projects/${project.id}/files/create`,
                token,
                "POST",
                { path },
              );
              setFiles((prev) => [...prev, file]);
            } catch (e) {
              setError(getError(e));
            }
          }}
          aria-label="Create file"
          title="Create file"
        >
          <Plus size={17} />
        </button>
      </div>
      <div className="explorer-root">
        <ChevronDown size={15} />
        <span>{project.title.toUpperCase()}</span>
      </div>
      <div className="file-list">
        {files.map((file) => (
          <button
            key={file.id}
            className={`file-row ${activePath === file.path ? "active-file" : ""}`}
            style={{
              paddingLeft: `${12 + file.path.split("/").length * 12}px`,
            }}
            onClick={() => void selectFile(file)}
            title={file.path}
          >
            {file.isDirectory ? <Folder size={15} /> : <FileCode2 size={15} />}
            <span>{file.path.split("/").pop()}</span>
          </button>
        ))}
        {files.length === 0 && (
          <p className="files-empty">No files yet. Add one to get started.</p>
        )}
      </div>
      <div className="explorer-foot">
        <span>✳</span> YOUR BUILDING SPACE
      </div>
    </section>
  );
}
