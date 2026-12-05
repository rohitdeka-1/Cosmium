import { useState } from "react";
import { ChevronDown, ChevronUp, Play, Terminal } from "lucide-react";
import { api, type FileEntry } from "../api";
import { getError, Spinner } from "./Shared";

type ExecutionResult = {
  language: string;
  version: string;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
};

type Props = {
  projectId: string;
  token: string;
  files: FileEntry[];
  activePath: string;
  flush: () => Promise<void>;
};

const runnable = /\.(?:ts|tsx|js|mjs|cjs|py|cpp|cc|c|java|go|rs|rb|php|sh)$/i;

export default function ExecutionPanel({ projectId, token, files, activePath, flush }: Props) {
  const [open, setOpen] = useState(false);
  const [entryOverride, setEntryOverride] = useState("");
  const [stdin, setStdin] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [error, setError] = useState("");
  const candidates = files.filter((file) => !file.isDirectory && runnable.test(file.path));
  const entryPath = candidates.some((file) => file.path === entryOverride)
    ? entryOverride
    : candidates.some((file) => file.path === activePath)
      ? activePath
      : candidates[0]?.path ?? "";

  async function run() {
    if (!entryPath || running) return;
    setOpen(true);
    setRunning(true);
    setResult(null);
    setError("");
    try {
      await flush();
      const output = await api<ExecutionResult>(`/projects/${projectId}/run`, token, "POST", {
        entryFilePath: entryPath,
        stdin,
      });
      setResult(output);
    } catch (err) {
      setError(getError(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className={`execution-panel${open ? " is-open" : ""}`} aria-label="Code output">
      <div className="terminal-bar">
        <button className="output-toggle" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="execution-content">
          <Terminal size={15} /> OUTPUT {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
        <button className="run-button" type="button" onClick={() => void run()} disabled={!entryPath || running}>
          {running ? <Spinner /> : <Play size={14} />} {running ? "Running…" : "Run"}
        </button>
      </div>
      {open && <div className="execution-content" id="execution-content">
        <div className="execution-controls">
          <label>Entry file
            <select value={entryPath} onChange={(event) => setEntryOverride(event.target.value)} disabled={running || !candidates.length}>
              {!candidates.length && <option value="">No runnable files</option>}
              {candidates.map((file) => <option key={file.path} value={file.path}>{file.path}</option>)}
            </select>
          </label>
          <label>Standard input (optional)
            <textarea value={stdin} onChange={(event) => setStdin(event.target.value)} maxLength={10000} disabled={running} placeholder="Input for your program" />
          </label>
          <p>Running sends this project’s files to the configured execution service.</p>
        </div>
        <div className="execution-output" aria-live="polite">
          {running ? <p>Running {entryPath}…</p> : error ? <p className="execution-error">{error}</p> : result ? <>
            <div className="execution-status">{result.language} {result.version} · {result.signal ? `Signal: ${result.signal}` : result.exitCode === null ? "Exit status unavailable" : `Exit code: ${result.exitCode}`}</div>
            {result.stdout && <pre>{result.stdout}</pre>}
            {result.stderr && <pre className="execution-error">{result.stderr}</pre>}
            {!result.stdout && !result.stderr && <p>Program finished without output.</p>}
          </> : <p>Select an entry file and run it to see output here.</p>}
        </div>
      </div>}
    </section>
  );
}
