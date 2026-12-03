// Pure functions: no file access, no server. Easy to test.

function todayString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysUntil(deadline, today) {
  const [dy, dm, dd] = deadline.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.round((Date.UTC(dy, dm - 1, dd) - Date.UTC(ty, tm - 1, td)) / MS_PER_DAY);
}

function getUrgency(request, today) {
  if (request.status === 'done') return null;
  const days = daysUntil(request.deadline, today);
  if (days < 0) return 'overdue';
  if (days <= 2) return 'soon';
  return null;
}

function addUrgency(request, today) {
  return { ...request, urgency: getUrgency(request, today) };
}

function priorityRank(request) {
  if (request.status === 'done') return 4;
  if (request.urgency === 'overdue') return 0;
  if (request.is_urgent) return 1;
  if (request.urgency === 'soon') return 2;
  return 3;
}

function sortByPriority(requests) {
  return [...requests].sort((a, b) => {
    const rankDiff = priorityRank(a) - priorityRank(b);
    if (rankDiff !== 0) return rankDiff;
    if (a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1;
    return b.id - a.id;
  });
}

module.exports = { todayString, daysUntil, getUrgency, addUrgency, sortByPriority };