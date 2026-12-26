import { SELF } from "cloudflare:test";
import { expect, it, vi } from "vitest";
import worker from "../src/index";

const apex = "https://pistacks.com";
const hub = "https://hub.pistacks.com";

it.each([
  "/", "/?source=other", "/mcp?source=polar", "/index.html?audit_paid=1", "/index.html", "/mcp", "/healthz", "/readyz", "/assets/app.js", "/cellgrid.svg",
  "/health", "/sitemap.xml", "/robots.txt", "/buyers/a%20b?ref=a%2Fb&ref=c+d",
])("forwards %s to the gateway with a fixed authority", async path => {
  const spoofed = ["X-Forwarded-Host", "X-Forwarded-Proto", "X-Forwarded-For", "Forwarded", "X-Forwarded-Port"];
  const headers = new Headers({ Host: "other.example", Cookie: "session=private" });
  for (const name of spoofed) headers.set(name, "untrusted");
  const fetch = vi.fn(async (_request: Request) => new Response("gateway", { status: 202 }));
  const response = await worker.fetch(new Request(apex + path, { headers }), {
    CELLGRID_GATEWAY: { fetch },
  } as unknown as Env);
  expect(response.status).toBe(202);
  expect(await response.text()).toBe("gateway");
  expect(fetch).toHaveBeenCalledTimes(1);
  const [request] = fetch.mock.calls[0];
  expect(request.url).toBe(apex + path);
  expect(request.headers.get("Host")).toBe("pistacks.com");
  expect(request.headers.has("Cookie")).toBe(false);
  for (const name of spoofed) expect(request.headers.has(name)).toBe(false);
});

it("streams MCP POSTs from localhost and returns only host-only session cookies", async () => {
  const body = '{"jsonrpc":"2.0"}';
  const headers = {
    Authorization: "Bearer test", Origin: apex, Accept: "application/json, text/event-stream",
    "Content-Type": "application/json", "Content-Length": String(body.length),
    "MCP-Protocol-Version": "2025-06-18", "Mcp-Session-Id": "session",
    "If-None-Match": '"abc"', "If-Modified-Since": "Tue, 01 Jan 2030 00:00:00 GMT",
  };
  const safe = ["session=test; Secure; HttpOnly", "pref=1; Expires=Tue, 01 Jan 2030 00:00:00 GMT"];
  const fetch = vi.fn(async (_request: Request) => {
    const result = new Response("event", { headers: { "Content-Type": "text/event-stream" } });
    for (const cookie of [...safe, "bad=1; Domain=.pistacks.com", "bad=2; dOmAiN = pistacks.com; Secure"]) {
      result.headers.append("Set-Cookie", cookie);
    }
    return result;
  });
  const response = await worker.fetch(new Request("http://localhost:5108/mcp?q=1", {
    method: "POST", headers: { ...headers, Cookie: "session=test" }, body,
  }), { CELLGRID_GATEWAY: { fetch } } as unknown as Env);
  const [request] = fetch.mock.calls[0];
  expect(request.url).toBe(apex + "/mcp?q=1");
  expect(request.method).toBe("POST");
  expect(request.headers.has("Cookie")).toBe(false);
  for (const [name, value] of Object.entries(headers)) expect(request.headers.get(name), name).toBe(value);
  expect(await request.text()).toBe(body);
  expect(response.headers.getSetCookie()).toEqual(safe);
  expect(response.headers.get("Content-Type")).toBe("text/event-stream");
  expect(await response.text()).toBe("event");
});

it("returns 503 without a gateway binding", async () => {
  const response = await worker.fetch(new Request(apex), {} as Env);
  expect(response.status).toBe(503);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

it.each([
  "/products/clearmark", "/products/clearsheet-mcp/", "/.well-known/mcp.json", "/mcp.json",
  "/api/catalog", "/catalog.json", "/llms.txt",
])("moves %s permanently without losing query parameters", async path => {
  for (const query of ["", "?src=a%2Fb&src=c+d"]) {
    const response = await SELF.fetch(apex + path + query, { redirect: "manual" });
    expect(response.status).toBe(301);
    expect(response.headers.get("Location")).toBe(hub + path + query);
    expect((await SELF.fetch(hub + path + query)).status).toBe(200);
  }
});

it.each([
  "/services/excel-sales-dashboard", "/api/v1/config",
  "/samples/excel-sales-dashboard-sample.xlsx",
  "/logo.png", "/favicon.png", "/security", "/support", "/privacy", "/terms",
  "/7f4e9a2c1b8d4e6f9a0c3b5d7e1f2a4c.txt",
])("serves %s directly on both hosts without cookies", async path => {
  for (const origin of [apex, hub]) {
    const response = await SELF.fetch(origin + path, { redirect: "manual" });
    expect(response.status).toBe(200);
    expect(response.headers.has("Set-Cookie")).toBe(false);
  }
});

it.each([
  "/services/billing-leakage-audit", "/services/clearrenewal-audit",
  "/samples/clearrenewal-leakage-audit-sample.xlsx",
])("returns 404 for retired resource %s on both hosts", async path => {
  for (const origin of [apex, hub]) {
    expect((await SELF.fetch(origin + path, { redirect: "manual" })).status).toBe(404);
  }
});
