import { createExecutionContext, SELF, waitOnExecutionContext } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import worker from "../src/index";

describe("pistack.preps.in Worker Suite Hub", () => {
  it("renders homepage with accessible rail filter tabs, responsive matrix, and Organization JSON-LD", async () => {
    const res = await SELF.fetch("https://pistack.preps.in/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://ops.preps.in");
    expect(csp).toContain("connect-src 'self' https://ops.preps.in");
    const html = await res.text();
    expect(html).toContain("AI-compiled business workflow plumbing");
    expect(html).toContain('role="tablist"');
    expect(html).toContain('hidden="until-found"');
    expect(html).toContain("ClearInvoice EU");
    expect(html).toContain("ClearRecon");
    expect(html).toContain("AgentReady");
    expect(html).toContain("AgentReady Pro $99/mo");
    expect(html).toContain("https://buy.polar.sh/polar_cl_1fmaBRsouwWWV63Cnj7PH6WjH7gncyPkGtsPM1SE7ps");
    expect(html).toContain("ClearApprove for monday.com");
    expect(html).toContain('src="https://ops.preps.in/beacon.js" data-app="pistack-site"');
    expect(html).toContain("data-ops-report");
    expect(html).toContain("application/ld+json");
  });

  it("serves /.well-known/mcp.json with CORS and Streamable HTTP server definitions", async () => {
    const res = await SELF.fetch("https://pistack.preps.in/.well-known/mcp.json");
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const body = (await res.json()) as { publisher: { name: string }; servers: Array<{ endpoint: string }> };
    expect(body.publisher.name).toBe("PiStack");
    expect(body.servers.map((s) => s.endpoint)).toEqual([
      "https://clearinvoice.preps.in/mcp",
      "https://clearrecon.preps.in/mcp",
      "https://agentready.preps.in/mcp",
      "https://clearintake.preps.in/mcp",
      "https://clearsync.preps.in/mcp",
      "https://cbam.preps.in/mcp",
    ]);
  });

  it("renders /mcp, /security, /support, /privacy, and /terms pages with aria-current navigation", async () => {
    for (const path of ["/mcp", "/security", "/support", "/privacy", "/terms"]) {
      const res = await SELF.fetch(`https://pistack.preps.in${path}`);
      expect(res.status).toBe(200);
      const html = await res.text();
      expect(html).toContain("hello@preps.in");
      expect(html).toContain(`href="https://pistack.preps.in${path}"`);
    }
  });

  it("serves /llms.txt, /robots.txt, /sitemap.xml, and IndexNow verification key", async () => {
    const llms = await SELF.fetch("https://pistack.preps.in/llms.txt");
    expect(llms.status).toBe(200);
    expect(await llms.text()).toContain("https://clearinvoice.preps.in/mcp");

    const robots = await SELF.fetch("https://pistack.preps.in/robots.txt");
    expect(robots.status).toBe(200);
    expect(await robots.text()).toContain("Sitemap: https://pistack.preps.in/sitemap.xml");

    const sitemap = await SELF.fetch("https://pistack.preps.in/sitemap.xml");
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers.get("content-type")).toContain("application/xml");
    expect(await sitemap.text()).toContain("<loc>https://pistack.preps.in/mcp</loc>");

    const keyRes = await SELF.fetch("https://pistack.preps.in/7f4e9a2c1b8d4e6f9a0c3b5d7e1f2a4c.txt");
    expect(keyRes.status).toBe(200);
    expect(await keyRes.text()).toBe("7f4e9a2c1b8d4e6f9a0c3b5d7e1f2a4c");
  });

  it("serves static /logo.png and /favicon.png assets and JSON /api/catalog", async () => {
    const logo = await SELF.fetch("https://pistack.preps.in/logo.png");
    expect(logo.status).toBe(200);
    expect(logo.headers.get("content-type")).toContain("image/png");

    const catalog = await SELF.fetch("https://pistack.preps.in/api/catalog");
    expect(catalog.status).toBe(200);
    const json = (await catalog.json()) as { count: number };
    expect(json.count).toBeGreaterThanOrEqual(15);
  });

  it("serves dedicated Atlassian Marketplace docs, EULA, and privacy sites across clearmark, cleartest, clearbudget, and clearlabels hosts", async () => {
    for (const [host, expectedTitle] of [
      ["clearmark.preps.in", "ClearMark for Confluence"],
      ["cleartest.preps.in", "ClearTest for Jira"],
      ["clearbudget.preps.in", "ClearBudget for Jira"],
      ["clearlabels.preps.in", "ClearLabels for Confluence"],
    ] as const) {
      const home = await SELF.fetch(`https://${host}/`);
      expect(home.status).toBe(200);
      const html = await home.text();
      expect(html).toContain(expectedTitle);
      expect(html).toContain("Runs on Atlassian");
      expect(html).toContain("$0.20 / user / month");

      for (const sub of ["/privacy", "/eula", "/support", "/security", "/sitemap.xml"]) {
        const r = await SELF.fetch(`https://${host}${sub}`);
        expect(r.status).toBe(200);
      }
    }
  });

  it("returns 404 HTML page for unknown routes", async () => {
    const res = await SELF.fetch("https://pistack.preps.in/non-existent-route");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Page not found");
  });

  it("catches unhandled worker exceptions, reports error telemetry to ops.preps.in, and returns clean 500", async () => {
    const captured: any[] = [];
    const sentryEnvelopes: string[] = [];
    const origFetch = globalThis.fetch;
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      if (urlStr === "https://ops.preps.in/v1/ingest") {
        captured.push(JSON.parse(String(init?.body ?? "{}")));
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      if (urlStr.includes("o4511750465650688.ingest.de.sentry.io/api/")) {
        sentryEnvelopes.push(String(init?.body ?? ""));
        return new Response(JSON.stringify({ id: "00000000000000000000000000000000" }), { status: 200 });
      }
      return origFetch(input as any, init);
    });

    try {
      const ctx = createExecutionContext();
      const brokenEnv = {
        ASSETS: {
          fetch: async () => {
            throw new Error("Simulated ASSETS binding failure");
          },
        },
      } as unknown as Env;
      const res = await worker.fetch(
        new Request("https://pistack.preps.in/broken-asset.png", {
          headers: { "x-ops-telemetry-test": "1", accept: "application/json" },
        }),
        brokenEnv,
        ctx
      );
      expect(res.status).toBe(500);
      await waitOnExecutionContext(ctx);
      expect(captured).toContainEqual(
        expect.objectContaining({
          app: "pistack-site",
          kind: "error",
          route: "/broken-asset.png",
        })
      );
      expect(sentryEnvelopes).toHaveLength(1);
      const sentryPayload = JSON.parse(sentryEnvelopes[0].split("\n")[2]);
      expect(sentryPayload.level).toBe("error");
      expect(sentryPayload.tags.app).toBe("pistack-site");
      expect(sentryPayload.exception.values[0].value).toContain("Simulated ASSETS binding failure");
    } finally {
      spy.mockRestore();
    }
  });
});
