// Small discovery files for crawlers and registries: robots.txt, favicon, Glama ownership,
// MCP server card, security.txt. Static, no storage, no secrets. The tools are untouched.
import { VERSION } from './content.ts';

const REPO = 'https://github.com/zoeb-nomi/zoebnomi-mcp';
// Cloudflare's managed robots.txt adds its content signals above this at the edge.
const ROBOTS = 'User-agent: *\nDisallow: /mcp\n';
// RFC 9116 needs an Expires date; renew it each year (a test fails once it is past).
export const SECURITY_EXPIRES = '2027-12-20T00:00:00.000Z';
const SECURITY = `Contact: ${REPO}/issues/new\nExpires: ${SECURITY_EXPIRES}\nPreferred-Languages: en\nCanonical: https://mcp.zoebnomi.com/.well-known/security.txt\n`;
const GLAMA = { $schema: 'https://glama.ai/mcp/schemas/server.json', maintainers: ['zoeb-nomi'] };

// The site's favicon.ico (https://www.zoebnomi.com/favicon.ico), embedded so the Worker needs no fetch.
const FAVICON_B64 =
  'AAABAAIAEBAAAAAAIABcAQAAJgAAACAgAAAAACAAnAIAAIIBAACJUE5HDQoaCgAAAA1JSERSAAAAEAAAABAIBgAAAB/z/2EAAAEjSURBVHicpZI9S8NQFIafiA5OFoJ0C4hL/4BKi4ttJqlfpR2t6SAt6g8qljqIQlq3il1DhboGSrXRXxBcipCPIRGddGmSXvHd7jnnPrzn3ldyPt6/+IcW4hq+7wsBFqOKjuOSzW1TOjpElmV6vXsajTrlckkMYNs29fopF+dn+L5Pp3uHqhbEVwiCgIP9PQB0vYNayJNKrUQCpKRHDMOQnbzK7c01iqKIO/jRQ79PJpOJvTwX0Gq1qWknSSPxgOHwCUmSyOWyAHie+zdAu31FTdN+z7reFQdYlsX4ZUKxuAvAYPBIGH5GAiJzMBqN2drcoNm8BMA0TarV40hA5DdODQP3eTIzvJReJV2pzHfgvb4xNYyZ+vL62gwgMUgiSsyBiL4BktJjVCLbRngAAAAASUVORK5CYIKJUE5HDQoaCgAAAA1JSERSAAAAIAAAACAIBgAAAHN6evQAAAJjSURBVHic7ZffS1NhGMc/czlcYz9C04sapoIz74S80BIKu5jUnBMSIaTahOpvKCj1L6hWUGv+QFMM7DI1CaIuUrQbZ7CbhPRCtwOC2WFuzrMupGCc0L2bxxH0Xr083+c8z+e8z3ve5z26n5vRFHkcBflM/m8CfFtePlSAYyLOGxsbOJ1XMB43UlPtoNBQqPKx2aw89T/RBmBtbX1vkoLWVhcu11WsVgsAIyOj9PT2cb6xQSSkGIAkSQD0PHyAx+NO06ZnZgDw+bxCAEJ7IBKNUlt7VpU8HA4z+3mWyooKmpouaAcgSRLtHo/KHgj0A9Dd7RNKDoIlsJ8+RV1dXZotEonydnKS4uJi3G6XtgBut1tlGxwaIplM0tV1HYPBIAygy+UojsViNDQ2sbu7y6ePH7DZrMIxcjoJx8dfI8sy7Z62rJLnBKAoCi+Dvzef2Kd3KABTU9NEIlEuNzdjt9uPHiDYPwCA13sz6+RZA8wvfGFxMYTDUU19/bmjBxgc2Hv7u3duq+HmF4jFYtoBrK6u8m7mPWVlpbS0OFW63/+Mra0t7QCC/YMA+Ly3KChIfzyVShFaCmGxWLQB2Nz8wcTEG0wmEx0d11R6KLREPJ6gqKhIG4DRsTG2t7fp7OzAZDKlabIs09Pbh9lsFgmZeS/Y2dlhePgVACdLSpibnfujRaQojx/5+b6yQlVVpRBAxr0gkUjw/EWAlLK/e3m5/a9NK2cAFAUlHs84MIBOr0d3QIfMuARyOMzXrhtCAKWeNs7cv7evT97/CzJeAb3FwolLF4WCG2scB/rkdCE5jJH3EvwH+AW11cavwtCnrwAAAABJRU5ErkJggg==';
let favicon: Uint8Array | undefined;
function faviconBytes(): Uint8Array {
  return (favicon ??= Uint8Array.from(atob(FAVICON_B64), (c) => c.charCodeAt(0)));
}

// MCP server cards are still a draft (SEP-1649, continued in modelcontextprotocol PR 2127), so this
// follows the same core fields as the MCP Registry's server.json in this repo.
export function serverCard(origin: string): Record<string, unknown> {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
    name: 'io.github.zoeb-nomi/zoebnomi',
    title: 'Zoeb Nomi',
    description: 'Checks RAG citations against their sources (CrossSource method), plus claim checks. Read-only, free.',
    repository: { url: REPO, source: 'github' },
    version: VERSION,
    websiteUrl: 'https://www.zoebnomi.com/mcp/',
    remotes: [{ type: 'streamable-http', url: `${origin}/mcp` }],
  };
}

const DAY = 'public, max-age=86400';
const HOUR = 'public, max-age=3600';
const text = (body: string, cache: string) => new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': cache } });
const json = (body: unknown, cache: string) => new Response(JSON.stringify(body) + '\n', { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache } });

// Returns a response for a discovery path, or undefined when the path is not one of them.
export function discovery(pathname: string, origin: string): Response | undefined {
  switch (pathname) {
    case '/robots.txt': return text(ROBOTS, DAY);
    case '/favicon.ico': return new Response(faviconBytes() as BodyInit, { headers: { 'content-type': 'image/x-icon', 'cache-control': DAY } });
    case '/.well-known/glama.json': return json(GLAMA, HOUR);
    case '/.well-known/mcp/server-card.json': return json(serverCard(origin), HOUR);
    case '/.well-known/security.txt': return text(SECURITY, HOUR);
    default: return undefined;
  }
}
