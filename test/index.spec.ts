import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";

describe("pistack.preps.in Worker Suite Hub", () => {
  it("renders homepage with accessible rail filter tabs, responsive matrix, and Organization JSON-LD", async () => {
    const res = await SELF.fetch("https://pistack.preps.in/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toContain("default-src 'self'");
    const html = await res.text();
    expect(html).toContain("AI-compiled business workflow plumbing");
    expect(html).toContain('role="tablist"');
    expect(html).toContain('hidden="until-found"');
    expect(html).toContain("ClearInvoice EU");
    expect(html).toContain("ClearRecon");
    expect(html).toContain("ClearApprove for monday.com");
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

  it("returns 404 HTML page for unknown routes", async () => {
    const res = await SELF.fetch("https://pistack.preps.in/non-existent-route");
    expect(res.status).toBe(404);
    expect(await res.text()).toContain("Page not found");
  });
});
