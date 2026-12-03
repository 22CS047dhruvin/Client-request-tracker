const form = document.getElementById('request-form');
const formError = document.getElementById('form-error');
const listEl = document.getElementById('request-list');
const messageEl = document.getElementById('list-message');
const filtersEl = document.getElementById('filters');

let currentFilter = '';

const STATUS_LABELS = { new: 'New', in_progress: 'In progress', done: 'Done' };

// One helper so every API call handles errors the same way
async function api(path, options) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data.errors && data.errors.join(', ')) || 'Something went wrong');
  }
  return data;
}

async function loadRequests() {
  messageEl.textContent = 'Loading...';
  try {
    const query = currentFilter ? '?status=' + encodeURIComponent(currentFilter) : '';
    const requests = await api('/api/requests' + query);
    render(requests);
  } catch (err) {
    listEl.innerHTML = '';
    messageEl.textContent = 'Could not load requests: ' + err.message;
  }
}

function render(requests) {
  listEl.innerHTML = '';
  messageEl.textContent = requests.length === 0 ? 'No requests found.' : '';
  for (const r of requests) {
    listEl.appendChild(renderItem(r));
  }
}

function addBadge(parent, kind, text) {
  const badge = document.createElement('span');
  badge.className = 'badge ' + kind;
  badge.textContent = text;
  parent.appendChild(badge);
}

function renderItem(r) {
  const li = document.createElement('li');
  li.className = 'item' + (r.status === 'done' ? ' done' : '');

  const header = document.createElement('div');
  header.className = 'item-header';

  const name = document.createElement('strong');
  name.textContent = r.client_name;
  header.appendChild(name);

    if (r.status !== 'done') {
    if (r.urgency === 'overdue') addBadge(header, 'overdue', 'OVERDUE');
    if (r.is_urgent) addBadge(header, 'urgent', 'URGENT');
    if (r.urgency === 'soon') addBadge(header, 'soon', 'DUE SOON');
  }

  const desc = document.createElement('p');
  desc.textContent = r.description;

  const meta = document.createElement('p');
  meta.className = 'muted';
  meta.textContent = 'Deadline: ' + r.deadline;

  const controls = document.createElement('div');
  controls.className = 'controls';

  const select = document.createElement('select');
  for (const [value, label] of Object.entries(STATUS_LABELS)) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    opt.selected = r.status === value;
    select.appendChild(opt);
  }
  select.addEventListener('change', () =>
    updateRequest(r.id, { status: select.value })
  );

  const urgentBtn = document.createElement('button');
  urgentBtn.type = 'button';
  urgentBtn.textContent = r.is_urgent ? 'Remove urgent' : 'Mark urgent';
  urgentBtn.addEventListener('click', () =>
    updateRequest(r.id, { is_urgent: !r.is_urgent })
  );

  controls.append(select, urgentBtn);
  li.append(header, desc, meta, controls);
  return li;
}

async function updateRequest(id, changes) {
  try {
    await api('/api/requests/' + id, {
      method: 'PATCH',
      body: JSON.stringify(changes),
    });
    await loadRequests();
  } catch (err) {
    messageEl.textContent = 'Update failed: ' + err.message;
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.textContent = '';

  const payload = {
    client_name: document.getElementById('client_name').value,
    description: document.getElementById('description').value,
    deadline: document.getElementById('deadline').value,
    is_urgent: document.getElementById('is_urgent').checked,
  };

  try {
    await api('/api/requests', { method: 'POST', body: JSON.stringify(payload) });
    form.reset();
    await loadRequests();
  } catch (err) {
    formError.textContent = err.message;
  }
});

filtersEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-status]');
  if (!btn) return;
  currentFilter = btn.dataset.status;
  for (const b of filtersEl.querySelectorAll('button')) {
    b.classList.toggle('active', b === btn);
  }
  loadRequests();
});

loadRequests();