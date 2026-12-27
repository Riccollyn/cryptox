import assert from "node:assert/strict";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the CryptoX landing page", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>CryptoX — Crypto markets, made clear<\/title>/i);
  assert.match(html, /A simpler way to explore crypto markets\./);
  assert.match(html, /Spot trading, simplified/);
  assert.match(html, /href="\/login"/);
  assert.match(html, /How do withdrawals work\?/);
  assert.doesNotMatch(html, /codex-preview|Building your site|Your site is taking shape/i);
});

test("server-renders the CryptoX account login", async () => {
  const response = await render("/login");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Sign in to CryptoX/);
  assert.match(html, /Create account/);
  assert.match(html, /Forgot password\?/);
  assert.doesNotMatch(html, /Sign in with ChatGPT/i);
});

test("ships clean product metadata", async () => {
  const response = await render();
  const html = await response.text();
  assert.match(html, /portfolio tracking, withdrawals, and account support/i);
  assert.doesNotMatch(html, /virtual-balance|demo environment|simulated trading/i);
});
