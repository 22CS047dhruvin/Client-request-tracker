const form = document.getElementById('request-form');
const formError = document.getElementById('form-error');
const listEl = document.getElementById('request-list');
const messageEl = document.getElementById('list-message');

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
    const requests = await api('/api/requests');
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

function renderItem(r) {
  const li = document.createElement('li');
  li.className = 'item';

  const name = document.createElement('strong');
  name.textContent = r.client_name;

  const desc = document.createElement('p');
  desc.textContent = r.description;

  const meta = document.createElement('p');
  meta.className = 'muted';
  meta.textContent = 'Deadline: ' + r.deadline + ' | Status: ' + r.status;

  li.append(name, desc, meta);
  return li;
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

loadRequests();