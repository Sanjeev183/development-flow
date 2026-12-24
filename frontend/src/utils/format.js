export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isOverdue(incident) {
  if (!incident?.slaDeadline) return false;
  if (!['open', 'investigating'].includes(incident.status)) return false;
  return new Date(incident.slaDeadline).getTime() < Date.now();
}

export function slaLabel(incident) {
  if (!incident?.slaDeadline) return 'No SLA';
  if (['resolved', 'closed'].includes(incident.status)) return 'Inactive';
  const diff = new Date(incident.slaDeadline).getTime() - Date.now();
  if (diff < 0) return 'Overdue';
  const hours = Math.round(diff / (1000 * 60 * 60));
  if (hours < 24) return `${hours}h left`;
  return `${Math.round(hours / 24)}d left`;
}

export function titleCase(value = '') {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
