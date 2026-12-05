# mcp.marrow.team relay

Tiny Vercel project that serves the Marrow connector on our own domain, so Claude shows the Marrow icon.
Everything except the icons is forwarded to the Supabase function `marrow-mcp` (path `/via-mcp`, which makes the
function advertise `https://mcp.marrow.team` as its address).

Setup: import this repo in Vercel, set Root Directory to `mcp-relay`, Framework "Other", deploy, then add the domain
`mcp.marrow.team` and create the DNS record Vercel shows (CNAME `mcp` -> cname.vercel-dns.com).
