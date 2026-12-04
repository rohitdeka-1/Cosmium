import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { api, type FileEntry } from "../api";
import { getError } from "../components/Shared";

// Keeps the editor draft in sync with the project files on the server.
export function useWorkspaceFiles(
  projectId: string | undefined,
  token: string,
  setError: Dispatch<SetStateAction<string>>,
) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [activePath, setActivePath] = useState("");
  const [draft, setDraft] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved">(
    "saved",
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDraft = useRef("");
  const savedDraft = useRef("");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  function loadFiles(nextFiles: FileEntry[]) {
    const firstFile = nextFiles.find((file) => !file.isDirectory);
    const content = firstFile?.content || "";
    setFiles(nextFiles);
    setActivePath(firstFile?.path || "");
    setDraft(content);
    latestDraft.current = content;
    savedDraft.current = content;
    setSaveState("saved");
  }

  function queueSave(path: string, content: string) {
    if (!projectId || !path) return Promise.resolve();
    setSaveState("saving");
    const operation = saveQueue.current
      .catch(() => {})
      .then(async () => {
        await api(`/projects/${projectId}/files`, token, "PUT", {
          path,
          content,
        });
      });
    saveQueue.current = operation;
    operation
      .then(() => {
        if (activePath === path) {
          savedDraft.current = content;
          setSaveState(latestDraft.current === content ? "saved" : "unsaved");
        }
        setFiles((prev) =>
          prev.map((f) => (f.path === path ? { ...f, content } : f)),
        );
      })
      .catch((e) => {
        setSaveState("unsaved");
        setError(`Couldn't save ${path}: ${getError(e)}`);
      });
    return operation;
  }
  function edit(value: string) {
    setDraft(value);
    latestDraft.current = value;
    setSaveState("unsaved");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const path = activePath;
    saveTimer.current = setTimeout(() => {
      void queueSave(path, value);
    }, 800);
  }
  async function flush() {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (activePath && latestDraft.current !== savedDraft.current)
      await queueSave(activePath, latestDraft.current);
    else await saveQueue.current;
  }
  async function selectFile(file: FileEntry) {
    if (file.isDirectory || file.path === activePath) return;
    try {
      await flush();
      setActivePath(file.path);
      setDraft(file.content);
      latestDraft.current = file.content;
      savedDraft.current = file.content;
      setSaveState("saved");
    } catch {
      /* keep current file open on failed save */
    }
  }

  return {
    files,
    setFiles,
    activePath,
    draft,
    saveState,
    loadFiles,
    edit,
    flush,
    selectFile,
  };
}
