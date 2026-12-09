import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Play, Terminal } from "lucide-react";
import { api, type FileEntry } from "../api";
import { getError, Spinner } from "./Shared";
import ProjectSessionPanel from "./ProjectSessionPanel";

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

const extensions: Record<string, { language: string; package: string }> = {
  ts: { language: "typescript", package: "typescript" }, tsx: { language: "typescript", package: "typescript" },
  js: { language: "javascript", package: "node" }, jsx: { language: "javascript", package: "node" }, mjs: { language: "javascript", package: "node" }, cjs: { language: "javascript", package: "node" },
  py: { language: "python", package: "python" }, cpp: { language: "c++", package: "gcc" }, cc: { language: "c++", package: "gcc" },
  c: { language: "c", package: "gcc" }, java: { language: "java", package: "java" }, go: { language: "go", package: "go" },
  rs: { language: "rust", package: "rust" }, rb: { language: "ruby", package: "ruby" }, php: { language: "php", package: "php" },
  sh: { language: "bash", package: "bash" }, cs: { language: "csharp", package: "csharp" }, kt: { language: "kotlin", package: "kotlin" }, swift: { language: "swift", package: "swift" },
};
type Runtime = { language: string; version: string; aliases: string[] };

export default function ExecutionPanel({ projectId, token, files, activePath, flush }: Props) {
  const [open, setOpen] = useState(false);
  const [modeOverride, setModeOverride] = useState<"snippet" | "project" | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [entryOverride, setEntryOverride] = useState("");
  const [stdin, setStdin] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [error, setError] = useState("");
  const [runtimes, setRuntimes] = useState<Runtime[] | null>(null);
  const [runtimeRefresh, setRuntimeRefresh] = useState(0);
  // Choose the project runner only for APIs it can actually support. Keep the
  // manual switch available for projects that need a different entry point.
  const manifest = files.find((file) => file.path === "package.json" && !file.isDirectory);
  let dependencies: Record<string, unknown> = {};
  try {
    const parsed = manifest ? JSON.parse(manifest.content) : {};
    dependencies = { ...parsed.dependencies, ...parsed.devDependencies };
  } catch { /* An incomplete package.json should not prevent editing. */ }
  const hasSupportedImports = files.some((file) => !file.isDirectory && /\.[cm]?[jt]sx?$/.test(file.path) && /(?:from\s*|require\s*\()\s*['"](?:express|fastify|bullmq|ioredis|socket\.io)['"]/.test(file.content));
  const hasServer = files.some((file) => !file.isDirectory && /(^|\/)(?:server|app|index)\.[cm]?[jt]s$/.test(file.path));
  const hasPythonApp = files.some((file) => !file.isDirectory && /(^|\/)(?:app|server|main)\.py$/.test(file.path) && /(?:from\s+flask\s+import|import\s+flask)/.test(file.content));
  const activePythonNeedsPackages = files.some((file) => file.path === activePath && /\.py$/.test(file.path) && /(?:^|\n)\s*(?:from|import)\s+(?:flask|requests|redis|dotenv)(?:\b|\.)/.test(file.content));
  const recommendedMode = activePythonNeedsPackages || (hasServer && (Boolean(dependencies.express || dependencies.fastify || dependencies.bullmq || dependencies.ioredis || dependencies["socket.io"]) || hasSupportedImports)) || hasPythonApp ? "project" : "snippet";
  const extraProject = files.some(file => ['go.mod', 'Cargo.toml', 'bin/rails'].includes(file.path));
  const mode = modeOverride ?? (extraProject ? "project" : recommendedMode);
  const candidates = files.filter((file) => !file.isDirectory && !!extensions[file.path.split(".").pop()?.toLowerCase() || ""]);
  const entryPath = candidates.some((file) => file.path === entryOverride)
    ? entryOverride
    : candidates.some((file) => file.path === activePath)
      ? activePath
      : candidates[0]?.path ?? "";
  const target = extensions[entryPath.split(".").pop()?.toLowerCase() || ""];
  const available = target && runtimes?.some((runtime) => runtime.language === target.language || runtime.aliases.includes(target.language));
  useEffect(() => {
    let current = true;
    api<Runtime[]>(`/projects/${projectId}/runtimes`, token).then((result) => { if (current) setRuntimes(result); }).catch(() => { if (current) setRuntimes(null); });
    return () => { current = false; };
  }, [projectId, token, runtimeRefresh]);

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
    <section className={`execution-panel${open ? " is-open" : ""}${expanded && open ? " is-expanded" : ""}`} aria-label="Code output">
      <div className="terminal-bar">
        <button className="output-toggle" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="execution-content">
          <Terminal size={15} /> OUTPUT {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
        {open && <button className="output-expand" type="button" onClick={() => setExpanded(!expanded)} aria-label={expanded ? "Reduce output panel" : "Expand output panel"} title={expanded ? "Reduce output panel" : "Expand output panel"}>{expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>}
        {mode === "snippet" && <button className="run-button" type="button" onClick={() => void run()} disabled={!entryPath || running}>
          {running ? <Spinner /> : <Play size={14} />} {running ? "Running…" : "Run"}
        </button>}
      </div>
      {open && <div id="execution-content"><div className="execution-mode" aria-label="Execution mode"><button type="button" aria-pressed={mode === "snippet"} onClick={() => setModeOverride("snippet")}>Run file</button><button type="button" aria-pressed={mode === "project"} onClick={() => setModeOverride("project")}>Run project</button></div>
      {mode === "project" ? <ProjectSessionPanel projectId={projectId} token={token} files={files} activePath={activePath} flush={flush} /> : <div className="execution-content">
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
          {target && runtimes && !available && <p className="execution-runtime-warning">{target.language} is not installed in Piston. Install the “{target.package}” package on the execution service. <button type="button" className="runtime-refresh" onClick={() => setRuntimeRefresh((value) => value + 1)}>Refresh</button></p>}
          <p>Local JavaScript and TypeScript imports are bundled. Python includes workspace files. Other languages run the selected file; packages and services are not installed automatically.</p>
        </div>
        <div className="execution-output" aria-live="polite">
          {running ? <p>Running {entryPath}…</p> : error ? <><p className="execution-error">{error}</p>{error.includes("is not available in this runner") && <p>For Node.js API projects, try Run project if it is enabled on this server.</p>}</> : result ? <>
            <div className="execution-status">{result.language} {result.version} · {result.signal ? `Signal: ${result.signal}` : result.exitCode === null ? "Exit status unavailable" : `Exit code: ${result.exitCode}`}</div>
            {result.stdout && <pre>{result.stdout}</pre>}
            {result.stderr && <pre className="execution-error">{result.stderr}</pre>}
            {result.language === "python" && /ModuleNotFoundError: No module named ['"](?:flask|requests|redis|dotenv)['"]/.test(result.stderr) && <div className="execution-package-help"><p>This file needs a package that isn’t available in Run file. The project runner may have it if the Python environment is configured.</p><button type="button" className="runtime-refresh" onClick={() => setModeOverride("project")}>Open Run project</button><p>Project dependencies and external services may still be unavailable.</p></div>}
            {!result.stdout && !result.stderr && <p>Program finished without output.</p>}
          </> : <p>Select an entry file and run it to see output here.</p>}
        </div>
      </div>}</div>}
    </section>
  );
}
