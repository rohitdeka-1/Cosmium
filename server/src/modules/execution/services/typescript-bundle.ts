import { build, type Loader } from "esbuild";
import path from "node:path";
import { builtinModules } from "node:module";

type SourceFile = { path: string; content: string };

// Resolve imports only against the saved workspace; never load host files or packages.
export async function bundleTypeScript(files: SourceFile[], entryPath: string
): Promise<string> {
  const sources = new Map(files.map((file) => [file.path, file.content]));
  const extensions = [
    "",
    ".ts",
    ".tsx",
    ".js",
    ".mjs",
    ".cjs",
    ".jsx",
    ".json",
    "/index.ts",
    "/index.tsx",
    "/index.js",
    "/index.mjs",
    "/index.cjs",
    "/index.jsx",
  ];
  const loaders: Record<string, Loader> = {
    ".ts": "ts",
    ".tsx": "tsx",
    ".js": "js",
    ".mjs": "js",
    ".cjs": "js",
    ".jsx": "jsx",
    ".json": "json",
  };
  const builtins = new Set(builtinModules);
  const result = await build({
    entryPoints: [entryPath],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    target: "es2017",
    logLevel: "silent",
    tsconfigRaw: {},
    plugins: [
      {
        name: "workspace-files",
        setup(builder) {
          builder.onResolve({ filter: /.*/ }, (args) => {
            if (args.kind === "entry-point")
              return { path: entryPath, namespace: "workspace" };
            if (!args.path.startsWith(".")) {
              if (
                builtins.has(args.path) ||
                (args.path.startsWith("node:") &&
                  builtins.has(args.path.slice(5)))
              )
                return { path: args.path, external: true };
              return {
                errors: [
                  {
                    text: `Package '${args.path}' is not available in this runner. External dependencies require a different execution environment.`,
                  },
                ],
              };
            }
            const base = path.posix.normalize(
              path.posix.join(path.posix.dirname(args.importer), args.path),
            );
            const resolved = extensions
              .map((extension) => base + extension)
              .find((candidate) => sources.has(candidate));
            if (!resolved)
              return {
                errors: [
                  {
                    text: `Cannot find '${args.path}' imported by ${args.importer}.`,
                  },
                ],
              };
            return { path: resolved, namespace: "workspace" };
          });
          builder.onLoad({ filter: /.*/, namespace: "workspace" }, (args) => ({
            contents: sources.get(args.path)!,
            loader:
              loaders[path.posix.extname(args.path).toLowerCase()] ?? "ts",
          }));
        },
      },
    ],
  });
  return `// @ts-nocheck\n${result.outputFiles[0].text}`;
}
