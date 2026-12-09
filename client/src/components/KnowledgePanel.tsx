import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, FolderGit2, Lock, Sparkles, Trash2, Upload } from "lucide-react";
import { api, type User } from "../api";
import { getError, Spinner } from "./Shared";

export type KnowledgeSource = {
  id: string;
  type: "DOCUMENT" | "GITHUB_REPO";
  title: string;
  sourceUrl: string | null;
  isActive: boolean;
  chunkCount: number;
  createdAt: string;
};

type Props = {
  token: string;
  user: User;
  onUseTopic: (topic: string) => void;
  onUpgrade: () => void;
};

const readFileAsBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

export default function KnowledgePanel({
  token,
  user,
  onUseTopic,
  onUpgrade,
}: Props) {
  const isAdmin = user.role === "ADMIN";
  const canUseDocs =
    isAdmin || user.plan === "SCHOLAR" || user.plan === "MASTER";
  const canUseGithub = isAdmin || user.plan === "MASTER";

  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");
  const [pdfBase64, setPdfBase64] = useState("");
  const [repoUrl, setRepoUrl] = useState("");

  const loadSources = useCallback(async () => {
    if (!canUseDocs) return;
    setLoadingList(true);
    try {
      const data = await api<KnowledgeSource[]>("/rag/sources", token);
      setSources(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoadingList(false);
    }
  }, [canUseDocs, token]);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setStatus("");
    if (!docTitle.trim()) {
      setDocTitle(file.name.replace(/\.[^.]+$/, ""));
    }
    try {
      if (file.name.toLowerCase().endsWith(".pdf")) {
        const base64 = await readFileAsBase64(file);
        setPdfBase64(base64);
        setDocContent("");
        setStatus(`Ready to upload PDF: ${file.name}`);
      } else {
        const text = await file.text();
        setDocContent(text);
        setPdfBase64("");
        setStatus(`Loaded ${file.name} (${text.length.toLocaleString()} chars)`);
      }
    } catch (err) {
      setError(getError(err));
    }
  }

  async function handleUploadDoc(event: FormEvent) {
    event.preventDefault();
    if (!docTitle.trim() || (!docContent.trim() && !pdfBase64)) return;
    setSubmitting(true);
    setError("");
    setStatus("");
    try {
      const created = await api<KnowledgeSource>("/rag/documents", token, "POST", {
        title: docTitle.trim(),
        ...(pdfBase64 ? { pdfBase64 } : { content: docContent.trim() }),
      });
      setSources((prev) => [created, ...prev]);
      setDocTitle("");
      setDocContent("");
      setPdfBase64("");
      setStatus(`Indexed "${created.title}" (${created.chunkCount} chunks).`);
    } catch (err) {
      setError(getError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleImportGithub(event: FormEvent) {
    event.preventDefault();
    if (!repoUrl.trim()) return;
    setSubmitting(true);
    setError("");
    setStatus("");
    try {
      const created = await api<KnowledgeSource>("/rag/github", token, "POST", {
        repoUrl: repoUrl.trim(),
      });
      setSources((prev) => [created, ...prev]);
      setRepoUrl("");
      setStatus(`Indexed GitHub repo "${created.title}" (${created.chunkCount} chunks).`);
    } catch (err) {
      setError(getError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(source: KnowledgeSource) {
    setError("");
    try {
      const updated = await api<KnowledgeSource>(
        `/rag/sources/${source.id}`,
        token,
        "PATCH",
        { isActive: !source.isActive },
      );
      setSources((prev) => prev.map((s) => (s.id === source.id ? updated : s)));
    } catch (err) {
      setError(getError(err));
    }
  }

  async function handleDelete(source: KnowledgeSource) {
    if (!window.confirm(`Remove "${source.title}" from your knowledge base?`)) return;
    setError("");
    try {
      await api(`/rag/sources/${source.id}`, token, "DELETE");
      setSources((prev) => prev.filter((s) => s.id !== source.id));
    } catch (err) {
      setError(getError(err));
    }
  }

  if (!canUseDocs) {
    return (
      <section className="rag-panel rag-locked">
        <div className="rag-locked-info">
          <span className="rag-badge"><Lock size={12} /> SCHOLAR &amp; MASTER</span>
          <h3>Ground AI tutorials in your own Docs &amp; GitHub repos</h3>
          <p>
            Upgrade to <strong>Scholar</strong> to upload PDFs &amp; study notes, or{" "}
            <strong>Master</strong> to index public GitHub repositories for step-by-step explanations.
          </p>
        </div>
        <button type="button" className="primary" onClick={onUpgrade}>
          View plans <Sparkles size={14} />
        </button>
      </section>
    );
  }

  return (
    <section className="rag-panel">
      <div className="rag-head">
        <div>
          <span className="rag-badge">KNOWLEDGE BASE (RAG)</span>
          <h3>Ground your AI tutor</h3>
          <p>Active sources below are automatically retrieved when creating tutorials or asking for help.</p>
        </div>
      </div>

      <div className="rag-forms">
        <form className="rag-card" onSubmit={handleUploadDoc}>
          <div className="rag-card-title">
            <FileText size={16} /> <strong>Upload Document</strong> <span>Scholar+</span>
          </div>
          <input
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Document title (e.g. DBMS Notes Unit 2)"
            required
          />
          <label className="rag-file-btn">
            <Upload size={14} /> Choose `.pdf`, `.md`, `.txt`, or code file
            <input
              type="file"
              accept=".pdf,.txt,.md,.json,.csv,.ts,.tsx,.js,.py"
              onChange={(e) => void handleFileSelect(e)}
            />
          </label>
          {!pdfBase64 && (
            <textarea
              rows={3}
              value={docContent}
              onChange={(e) => setDocContent(e.target.value)}
              placeholder="Or paste notes / documentation text here..."
            />
          )}
          <button
            type="submit"
            className="primary"
            disabled={submitting || !docTitle.trim() || (!docContent.trim() && !pdfBase64)}
          >
            {submitting ? <Spinner /> : "Index Document"}
          </button>
        </form>

        <form className="rag-card" onSubmit={handleImportGithub}>
          <div className="rag-card-title">
            <FolderGit2 size={16} /> <strong>Explain GitHub Repo</strong> <span>Master</span>
          </div>
          {canUseGithub ? (
            <>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                required
              />
              <p className="rag-hint">
                Indexes key source files from any public GitHub repo so Cosmium can explain its architecture step by step.
              </p>
              <button
                type="submit"
                className="primary"
                disabled={submitting || !repoUrl.trim()}
              >
                {submitting ? <Spinner /> : "Index GitHub Repo"}
              </button>
            </>
          ) : (
            <div className="rag-master-upsell">
              <p>Upgrade to <strong>Master</strong> to index public GitHub repositories for project explanations.</p>
              <button type="button" onClick={onUpgrade}>Upgrade to Master</button>
            </div>
          )}
        </form>
      </div>

      {status && <p className="rag-status">{status}</p>}
      {error && <p className="error-box" role="alert">{error}</p>}

      {loadingList ? (
        <p className="rag-hint">Loading indexed sources…</p>
      ) : sources.length > 0 && (
        <div className="rag-sources">
          {sources.map((source) => (
            <div className={`rag-source-item${source.isActive ? "" : " paused"}`} key={source.id}>
              <div>
                <strong>
                  {source.type === "GITHUB_REPO" ? <FolderGit2 size={14} /> : <FileText size={14} />}
                  {source.title}
                </strong>
                <small>{source.chunkCount} chunks · {source.isActive ? "Active" : "Paused"}</small>
              </div>
              <div className="rag-source-actions">
                {source.type === "GITHUB_REPO" && (
                  <button
                    type="button"
                    onClick={() => onUseTopic(`Explain how ${source.title} works step by step`)}
                  >
                    Explain repo
                  </button>
                )}
                <button type="button" onClick={() => void handleToggle(source)}>
                  {source.isActive ? "Pause" : "Activate"}
                </button>
                <button
                  type="button"
                  className="rag-del"
                  aria-label={`Delete ${source.title}`}
                  onClick={() => void handleDelete(source)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
