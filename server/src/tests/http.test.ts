import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";

process.env.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET ||= "test-secret";
process.env.REFRESH_TOKEN_SECRET ||= "test-refresh-secret";

const { default: app } = await import("../app.ts");

test("unmatched routes return JSON and authentication requests are rate limited", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}`;
    const missing = await fetch(`${base}/missing`);
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), {
      success: false,
      message: "Route not found",
    });

    for (let i = 0; i < 20; i++) {
      const response = await fetch(`${base}/api/v1/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      assert.notEqual(response.status, 429);
    }
    const limited = await fetch(`${base}/api/v1/auth/login`, {
      method: "POST",
    });
    assert.equal(limited.status, 429);
    assert.deepEqual(await limited.json(), {
      success: false,
      message: "Too many requests. Please try again later.",
    });
    assert.ok(limited.headers.get("retry-after"));
  } finally {
    server.close();
  }
});
