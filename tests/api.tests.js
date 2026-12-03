const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Use a throwaway data file so tests never touch real data.
// This must be set BEFORE the server is loaded.
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracker-test-'));
process.env.DATA_FILE = path.join(tmpDir, 'requests.json');

const app = require('../server');

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve); // port 0 = pick any free port
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.close();
  server.closeAllConnections();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function call(method, url, body) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

const FAR = '2099-01-01'; // far in the future so it is never urgent

test('list starts empty', async () => {
  const res = await call('GET', '/api/requests');
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, []);
});

test('creates a valid request', async () => {
  const res = await call('POST', '/api/requests', {
    client_name: '  Acme Corp ',
    description: 'Redesign logo',
    deadline: FAR,
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.client_name, 'Acme Corp'); // trimmed
  assert.strictEqual(res.body.status, 'new');
  assert.strictEqual(res.body.is_urgent, false);
  assert.strictEqual(typeof res.body.id, 'number');
});

test('rejects missing name and bad date format', async () => {
  const res = await call('POST', '/api/requests', {
    client_name: '',
    description: 'x',
    deadline: 'nope',
  });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.errors.length, 2);
});

test('rejects an impossible calendar date', async () => {
  const res = await call('POST', '/api/requests', {
    client_name: 'Test',
    description: 'x',
    deadline: '2026-02-31',
  });
  assert.strictEqual(res.status, 400);
});

test('filters by status', async () => {
  const created = await call('POST', '/api/requests', {
    client_name: 'Filter Co',
    description: 'x',
    deadline: FAR,
  });
  await call('PATCH', `/api/requests/${created.body.id}`, { status: 'in_progress' });

  const res = await call('GET', '/api/requests?status=in_progress');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.length, 1);
  assert.strictEqual(res.body[0].id, created.body.id);
});

test('rejects an unknown status filter', async () => {
  const res = await call('GET', '/api/requests?status=banana');
  assert.strictEqual(res.status, 400);
});

test('updates status and urgent flag, and done clears urgency', async () => {
  const created = await call('POST', '/api/requests', {
    client_name: 'Update Co',
    description: 'x',
    deadline: '2020-01-01', // long overdue
  });
  assert.strictEqual(created.body.urgency, 'overdue');

  const res = await call('PATCH', `/api/requests/${created.body.id}`, {
    status: 'done',
    is_urgent: true,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'done');
  assert.strictEqual(res.body.is_urgent, true);
  assert.strictEqual(res.body.urgency, null);
});

test('patch returns 404 for an unknown id', async () => {
  const res = await call('PATCH', '/api/requests/9999', { status: 'done' });
  assert.strictEqual(res.status, 404);
});

test('patch rejects an invalid status and an empty update', async () => {
  const created = await call('POST', '/api/requests', {
    client_name: 'Patch Co',
    description: 'x',
    deadline: FAR,
  });
  const bad = await call('PATCH', `/api/requests/${created.body.id}`, { status: 'banana' });
  assert.strictEqual(bad.status, 400);

  const empty = await call('PATCH', `/api/requests/${created.body.id}`, {});
  assert.strictEqual(empty.status, 400);
});

test('overdue requests are listed first', async () => {
  await call('POST', '/api/requests', {
    client_name: 'Overdue Co',
    description: 'x',
    deadline: '2020-01-01',
  });
  const res = await call('GET', '/api/requests');
  assert.strictEqual(res.body[0].client_name, 'Overdue Co');
  assert.strictEqual(res.body[0].urgency, 'overdue');
});

test('data is saved to the file', () => {
  const saved = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
  assert.ok(saved.requests.length > 0);
  assert.ok(saved.nextId > saved.requests.length);
});