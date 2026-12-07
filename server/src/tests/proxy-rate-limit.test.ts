import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";

process.env.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET ||= "test-secret";
process.env.REFRESH_TOKEN_SECRET ||= "test-refresh-secret";
process.env.TRUST_PROXY_HOPS = "1";
const { default: app } = await import("../app.ts");

test("trusted proxy rate limits each client IP separately", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}/api/v1/auth/login`;
    const request = (forwarded: string) => fetch(url, {
      method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": forwarded }, body: "{}",
    });
    for (let i = 0; i < 20; i++) assert.notEqual((await request("203.0.113.11")).status, 429);
    // An untrusted earlier address does not bypass the closest client's limit.
    assert.equal((await request("203.0.113.99, 203.0.113.11")).status, 429);
    assert.notEqual((await request("203.0.113.12")).status, 429);
  } finally {
    server.close();
  }
});
