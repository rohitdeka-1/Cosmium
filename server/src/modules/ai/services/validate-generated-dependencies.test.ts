import { test } from "node:test";
import assert from "node:assert/strict";
import { validateGeneratedDependencies } from "./validate-generated-dependencies.ts";

const files = [{ path: "requirements.txt", content: "Flask==3.1.2" }];

test("accepts only a positive response from the runner", async () => {
  const request: typeof fetch = async (input, init) => {
    assert.equal(input, "http://runner/validate");
    assert.equal((init?.headers as Record<string, string>).authorization, "Bearer test-secret");
    assert.deepEqual(JSON.parse(String(init?.body)).files, files);
    return Response.json({ valid: true });
  };
  await validateGeneratedDependencies("project", "user", files, "http://runner/", "test-secret", request);
  await assert.rejects(validateGeneratedDependencies("project", "user", files, undefined, undefined), /not configured/);
  await assert.rejects(validateGeneratedDependencies("project", "user", files, "http://runner", "x", async () => { throw new Error("network"); }), /unavailable/);
  await assert.rejects(validateGeneratedDependencies("project", "user", files, "http://runner", "x", async () => Response.json({ error: "Unsupported Flask" }, { status: 400 })), /Unsupported Flask/);
  await assert.rejects(validateGeneratedDependencies("project", "user", files, "http://runner", "x", async () => Response.json({ error: "No active session for this project." }, { status: 400 })), /runner needs an update/);
  await assert.rejects(validateGeneratedDependencies("project", "user", files, "http://runner", "x", async () => Response.json({})), /could not validate/);
});
