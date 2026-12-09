// Check generated manifests with the same runner catalogue used when starting.
// Keep credentials on the server and never write generated files before this passes.
export async function validateGeneratedDependencies(
  projectId: string,
  userId: string,
  files: Array<{ path: string; content: string }>,
  url: string | undefined,
  secret: string | undefined,
  request: typeof fetch = fetch,
): Promise<void> {
  if (!url || !secret) {
    throw new Error("Cannot check project dependencies: the project runner is not configured. Please try again when it is available.");
  }
  let response: Response;
  try {
    response = await request(`${url.replace(/\/+$/, "")}/validate`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${secret}` },
      body: JSON.stringify({ projectId, userId, files }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error("Cannot check project dependencies: the project runner is unavailable. Please try again later.");
  }
  let result: { valid?: boolean; error?: string };
  try { result = await response.json() as { valid?: boolean; error?: string }; }
  catch { throw new Error("Cannot check project dependencies: the project runner returned an invalid response."); }
  if (result.error === "No active session for this project.") {
    throw new Error("The project runner needs an update before it can check project dependencies. Please try again after it has been updated.");
  }
  if (!response.ok || result.valid !== true) {
    const detail = typeof result.error === "string" ? result.error.slice(0, 300) : "The runner could not validate this project.";
    throw new Error(`This project cannot run with the available packages. ${detail}`);
  }
}
