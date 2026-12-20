// Discovery files and the paths that must stay 404.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SECURITY_EXPIRES } from '../src/discovery.ts';
import { handle } from '../src/worker.ts';

const get = (path: string, method = 'GET') => handle(new Request(`https://mcp.zoebnomi.com${path}`, { method }));

test('robots.txt disallows /mcp for all agents and leaves the rest open', async () => {
  const r = await get('/robots.txt');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type')!, /^text\/plain/);
  assert.ok(r.headers.get('cache-control'));
  const body = await r.text();
  assert.match(body, /^User-agent: \*$/m);
  assert.match(body, /^Disallow: \/mcp$/m);
  assert.doesNotMatch(body, /Disallow: \/(health)?\s*$/m);
});

test('favicon.ico is an icon file', async () => {
  const r = await get('/favicon.ico');
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/x-icon');
  assert.ok(r.headers.get('cache-control'));
  const b = new Uint8Array(await r.arrayBuffer());
  assert.deepEqual([...b.slice(0, 4)], [0, 0, 1, 0]);
  assert.ok(b.length > 100 && b.length < 10000);
});

test('glama.json names the maintainer', async () => {
  const r = await get('/.well-known/glama.json');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type')!, /^application\/json/);
  assert.ok(r.headers.get('cache-control'));
  assert.deepEqual(await r.json(), { $schema: 'https://glama.ai/mcp/schemas/server.json', maintainers: ['zoeb-nomi'] });
});

test('server card carries the same core fields as server.json and invents nothing', async () => {
  const r = await get('/.well-known/mcp/server-card.json');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type')!, /^application\/json/);
  assert.ok(r.headers.get('cache-control'));
  const card = (await r.json()) as Record<string, unknown>;
  const sj = JSON.parse(readFileSync(new URL('../server.json', import.meta.url), 'utf8')) as Record<string, unknown>;
  for (const k of ['name', 'title', 'description', 'repository', 'websiteUrl', 'remotes']) assert.deepEqual(card[k], sj[k], k);
  assert.equal(card.capabilities, undefined);
  assert.equal(card.authentication, undefined);
});

test('security.txt is RFC 9116 shaped, with a future Expires and no email', async () => {
  const r = await get('/.well-known/security.txt');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type')!, /^text\/plain/);
  assert.ok(r.headers.get('cache-control'));
  const body = await r.text();
  assert.match(body, /^Contact: https:\/\/github\.com\/zoeb-nomi\/zoebnomi-mcp\/issues\/new$/m);
  assert.match(body, /^Expires: /m);
  assert.doesNotMatch(body, /@|mailto:/);
  assert.ok(Date.parse(SECURITY_EXPIRES) > Date.now(), 'security.txt Expires has passed; renew it in src/discovery.ts');
});

test('HEAD works on discovery files and POST does not', async () => {
  const h = await get('/robots.txt', 'HEAD');
  assert.equal(h.status, 200);
  assert.equal(await h.text(), '');
  assert.equal((await get('/robots.txt', 'POST')).status, 404);
});

test('sign-in and agent-card paths stay a plain, cacheable 404', async () => {
  for (const p of [
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
    '/.well-known/oauth-authorization-server',
    '/.well-known/agent-card.json',
    '/.well-known/agent.json',
    '/.well-known/ai-catalog.json',
  ]) {
    const r = await get(p);
    assert.equal(r.status, 404, p);
    assert.match(r.headers.get('content-type')!, /^text\/plain/);
    assert.ok(r.headers.get('cache-control'));
    assert.equal(await r.text(), 'Not found\n');
  }
});
