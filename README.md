# PiStack Official Suite Hub (`pistacks.com`)

Cloudflare Worker serving the official PiStack B2B AI-Compiled Workflow Suite catalog (`https://pistacks.com`), Streamable HTTP MCP discovery registry (`/.well-known/mcp.json`, `/mcp`), Zero-Eval & Zero-Egress Security brief (`/security`), legal/SLA pages (`/privacy`, `/terms`, `/support`), `llms.txt`, `sitemap.xml`, and IndexNow verification.

## Domain routing

Domain bindings are managed outside Wrangler. Route both columns to this Worker over HTTPS so it can serve the canonical sites and issue permanent redirects for the aliases.

| Canonical host | Redirect aliases |
| --- | --- |
| pistacks.com | www.pistacks.com, pistack.preps.in |
| clearmark.pistacks.com | clearmark.preps.in |
| cleartest.pistacks.com | cleartest.preps.in |
| clearbudget.pistacks.com | clearbudget.preps.in |
| clearlabels.pistacks.com | clearlabels.preps.in |
