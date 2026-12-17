# PiStack Official Suite Hub (`hub.pistacks.com`)

Cloudflare Worker serving the official PiStack B2B AI-Compiled Workflow Suite catalog (`https://hub.pistacks.com`), Streamable HTTP MCP discovery registry (`/.well-known/mcp.json`, `/mcp`), Zero-Eval & Zero-Egress Security brief (`/security`), legal/SLA pages (`/privacy`, `/terms`, `/support`), `llms.txt`, `sitemap.xml`, and IndexNow verification.

## Domain routing

Domain bindings are managed outside Wrangler. Route both columns to this Worker over HTTPS so it can serve the canonical sites and issue permanent redirects for the aliases.

| Canonical host | Redirect aliases |
| --- | --- |
| hub.pistacks.com | www.hub.pistacks.com, pistack.preps.in |
| pistacks.com | www.pistacks.com |
| clearmark.pistacks.com | clearmark.preps.in |
| cleartest.pistacks.com | cleartest.preps.in |
| clearbudget.pistacks.com | clearbudget.preps.in |
| clearlabels.pistacks.com | clearlabels.preps.in |

On `pistacks.com` and localhost, the Worker serves service pages, intake, sample workbooks, logo, favicon, security, support, legal pages and IndexNow verification directly. Product pages, catalog and MCP discovery JSON, and `llms.txt` redirect permanently to the hub. All other requests, including `/mcp`, go to the B2B Sourcing Network via the `CELLGRID_GATEWAY` service binding to `cellgrid-gateway`. Only host-only gateway cookies pass through.

Preview the studio with `npm run dev -- --local --local-upstream hub.pistacks.com`. To preview the sourcing app through the apex locally, run the gateway Worker alongside `npm run dev -- --local`.
