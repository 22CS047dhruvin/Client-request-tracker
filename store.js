const fs = require('fs');
const path = require('path');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'requests.json');
const DATA_DIR = path.dirname(DATA_FILE);

function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return { nextId: 1, requests: [] };
    throw err;
  }
}

function save(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function getRequest(id) {
  return load().requests.find((r) => r.id === id);
}

function createRequest({ client_name, description, deadline, is_urgent }) {
  const data = load();
  const request = {
    id: data.nextId,
    client_name,
    description,
    deadline,
    status: 'new',
    is_urgent: Boolean(is_urgent),
    created_at: new Date().toISOString(),
  };
  data.nextId += 1;
  data.requests.push(request);
  save(data);
  return request;
}

function listRequests(status) {
  const all = load().requests;
  const filtered = status ? all.filter((r) => r.status === status) : all;
  return filtered.sort((a, b) => b.id - a.id);
}

function updateRequest(id, updates) {
  const data = load();
  const request = data.requests.find((r) => r.id === id);
  if (!request) return undefined;
  if (updates.status !== undefined) request.status = updates.status;
  if (updates.is_urgent !== undefined) request.is_urgent = updates.is_urgent;
  save(data);
  return request;
}

module.exports = { getRequest, createRequest, listRequests, updateRequest };