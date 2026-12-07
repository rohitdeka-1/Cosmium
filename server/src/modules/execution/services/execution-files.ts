import path from "node:path";
import { bundleTypeScript } from "./typescript-bundle.ts";

type SourceFile = { path: string; content: string };
type PistonFile = { name: string; content: string };

export async function prepareExecutionFiles(language: string, entry: SourceFile, files: SourceFile[]
): Promise<PistonFile[]> {
  if (language === "typescript" || language === "javascript") {
    const content = await bundleTypeScript(files, entry.path);
    return [{ name: language === "typescript" ? "main" : "main.js", content }];
  }

  if (language === "python") {
    // Keep Python module paths and package files so local imports can resolve.
    return [entry, ...files.filter((file) => file.path !== entry.path)].map(
      (file) => ({ name: file.path, content: file.content }),
    );
  }

  // Several Piston runtimes append their own extension and compile every text
  // file. Submit only the entrypoint to avoid compiling unrelated project files.
  const baseName = path.posix.basename(entry.path);
  const name = ["c", "c++", "go", "java"].includes(language)
    ? baseName.replace(/\.[^.]+$/, "")
    : baseName;
  return [{ name, content: entry.content }];
}
