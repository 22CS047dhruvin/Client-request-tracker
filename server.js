const express = require('express');
const path = require('path');
const store = require('./store');
const { addUrgency, sortByPriority, todayString } = require('./urgency');

const app = express();
const PORT = process.env.PORT || 3000;
const VALID_STATUSES = ['new', 'in_progress', 'done'];

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function isValidDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

// Create a request
app.post('/api/requests', (req, res) => {
  const { client_name, description, deadline, is_urgent } = req.body || {};
  const errors = [];

  if (typeof client_name !== 'string' || !client_name.trim()) {
    errors.push('client_name is required');
  }
  if (typeof description !== 'string' || !description.trim()) {
    errors.push('description is required');
  }
  if (!isValidDate(deadline)) {
    errors.push('deadline must be a valid date in YYYY-MM-DD format');
  }
  if (is_urgent !== undefined && typeof is_urgent !== 'boolean') {
    errors.push('is_urgent must be true or false');
  }

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const created = store.createRequest({
    client_name: client_name.trim(),
    description: description.trim(),
    deadline,
    is_urgent: Boolean(is_urgent),
  });
    res.status(201).json(addUrgency(created, todayString()));
});

// List requests, optionally filtered by status
app.get('/api/requests', (req, res) => {
  const { status } = req.query;
  if (status && !VALID_STATUSES.includes(status)) {
    return res
      .status(400)
      .json({ errors: [`status must be one of: ${VALID_STATUSES.join(', ')}`] });
  }
    const today = todayString();
  const list = store.listRequests(status).map((r) => addUrgency(r, today));
  res.json(sortByPriority(list));
});

// Update status and/or urgent flag
app.patch('/api/requests/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ errors: ['id must be an integer'] });
  }

  if (!store.getRequest(id)) {
    return res.status(404).json({ errors: ['request not found'] });
  }

  const { status, is_urgent } = req.body || {};
  const updates = {};
  const errors = [];

  if (status !== undefined) {
    if (!VALID_STATUSES.includes(status)) {
      errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    } else {
      updates.status = status;
    }
  }
  if (is_urgent !== undefined) {
    if (typeof is_urgent !== 'boolean') {
      errors.push('is_urgent must be true or false');
    } else {
      updates.is_urgent = is_urgent;
    }
  }
  if (errors.length === 0 && Object.keys(updates).length === 0) {
    errors.push('provide status and/or is_urgent');
  }

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

    res.json(addUrgency(store.updateRequest(id, updates), todayString()));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;