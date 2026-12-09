import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { api, type FileEntry } from "../api";
import { getError } from "../components/Shared";

const AUTOSAVE_DELAY_MS = 2500;

// Keeps the editor draft in sync with the project files on the server.
export function useWorkspaceFiles(
  projectId: string | undefined,
  token: string,
  setError: Dispatch<SetStateAction<string>>,
) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [activePath, setActivePath] = useState("");
  const [openPaths, setOpenPaths] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved">(
    "saved",
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDraft = useRef("");
  const savedDraft = useRef("");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const activePathRef = useRef("");
  const filesRef = useRef<FileEntry[]>([]);
  const transition = useRef(0);
  filesRef.current = files;

  function loadFiles(nextFiles: FileEntry[]) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    saveQueue.current = Promise.resolve();
    const firstFile = nextFiles.find((file) => !file.isDirectory);
    const content = firstFile?.content || "";
    transition.current++;
    filesRef.current = nextFiles;
    setFiles(nextFiles);
    setActivePath(firstFile?.path || "");
    activePathRef.current = firstFile?.path || "";
    setOpenPaths(firstFile ? [firstFile.path] : []);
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
        if (activePathRef.current === path) {
          savedDraft.current = content;
          setSaveState(latestDraft.current === content ? "saved" : "unsaved");
        }
        filesRef.current = filesRef.current.map((f) =>
          f.path === path ? { ...f, content } : f,
        );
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
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (value === savedDraft.current) {
      setSaveState("saved");
      return;
    }
    setSaveState("unsaved");
    const path = activePath;
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void queueSave(path, value).catch(() => {});
    }, AUTOSAVE_DELAY_MS);
  }

  useEffect(() => {
    const handleSaveShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void flush();
      }
    };
    window.addEventListener("keydown", handleSaveShortcut);
    return () => window.removeEventListener("keydown", handleSaveShortcut);
  });
  async function flush() {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (latestDraft.current === savedDraft.current) await saveQueue.current;
    while (activePathRef.current && latestDraft.current !== savedDraft.current) {
      await queueSave(activePathRef.current, latestDraft.current);
    }
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
  }
  async function selectFile(file: FileEntry) {
    if (file.isDirectory) return;
    const request = ++transition.current;
    if (file.path === activePathRef.current) return;
    try {
      await flush();
      if (request !== transition.current) return;
      const current = filesRef.current.find((f) => f.path === file.path);
      if (!current || current.isDirectory) return;
      setOpenPaths((paths) => paths.includes(current.path) ? paths : [...paths, current.path]);
      activePathRef.current = current.path;
      setActivePath(current.path);
      setDraft(current.content);
      latestDraft.current = current.content;
      savedDraft.current = current.content;
      setSaveState("saved");
    } catch {
      /* keep current file open on failed save */
    }
  }

  async function closeFile(path: string) {
    const request = ++transition.current;
    if (path !== activePathRef.current) {
      setOpenPaths((paths) => paths.filter((item) => item !== path));
      return;
    }
    try {
      await flush();
      if (request !== transition.current) return;
      const index = openPaths.indexOf(path);
      const remaining = openPaths.filter((item) => item !== path);
      const nextPath = remaining[Math.min(index, remaining.length - 1)] || "";
      const content = filesRef.current.find((f) => f.path === nextPath)?.content || "";
      setOpenPaths(remaining);
      activePathRef.current = nextPath;
      setActivePath(nextPath);
      setDraft(content);
      latestDraft.current = content;
      savedDraft.current = content;
      setSaveState("saved");
    } catch {
      /* Keep the tab open if saving fails. */
    }
  }

  return {
    files,
    setFiles,
    activePath,
    openPaths,
    closeFile,
    draft,
    saveState,
    loadFiles,
    edit,
    flush,
    selectFile,
  };
}
