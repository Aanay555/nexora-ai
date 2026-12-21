# Nexora AI • Pilot release
The public / page runs sample policy decisions, keeps a temporary decision log and calls the same policy via POST /api/mcp. No live order or ad is placed. The public tool is deterministic, not an LLM. Public GET /api/mcp is a status page. For MCP select Streamable HTTP and append /api/mcp to the deployment URL. Use initialize, notifications/initialized, tools/list and tools/call. The only public tool is nexora_preview_policy.

Example tool arguments

    {"topic":"Discount","price":4200,"cap":10,"requested":20}

Expected result is owner review without an approved price. Try requested 5 for PKR 3,990.

## Owner access
Existing dashboard moved to /workspace. Legacy direct share links should be replaced with the public demo. The dashboard and non-MCP API depend on NEXORA_OWNER_PASSWORD in Vercel environment variables. Use a unique long ASCII password stored in a password manager. Basic login username is owner. If omitted the dashboard and private APIs intentionally return 503. Keep credentials out of Git. Only use HTTPS in deployment.
MCP_SECRET_KEY enables bearer-authenticated offer lookup. Leave NEXORA_MCP_WRITES unset. Booking and social posts require explicit opt-in and live credentials. Blog publishing is excluded from MCP. Keep demo and production data separate. This pilot is not a multi-tenant release. Recheck provider credentials and owner access before using real data.
Owner sales route holds close_sale for review. No inventory change or automatic reservation. Gemini failures are unscored. Evaluations simulate responses. Verify integration outcomes independently.
## Local validation
npm ci
npx next build --webpack
npx next start -H 127.0.0.1 -p 3100
In another terminal run node tests/pilot.mjs
