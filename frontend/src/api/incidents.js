import api from './client';

export async function listIncidents(params = {}) {
  const { data } = await api.get('/incidents', { params });
  return data.data.incidents;
}

export async function getIncident(id) {
  const { data } = await api.get(`/incidents/${id}`);
  return data.data.incident;
}

export async function createIncident(payload) {
  const { data } = await api.post('/incidents', payload);
  return data.data.incident;
}

export async function updateIncident(id, payload) {
  const { data } = await api.patch(`/incidents/${id}`, payload);
  return data.data.incident;
}

export async function deleteIncident(id) {
  const { data } = await api.delete(`/incidents/${id}`);
  return data;
}

export async function listComments(id) {
  const { data } = await api.get(`/incidents/${id}/comments`);
  return data.data.comments;
}

export async function addComment(id, body) {
  const { data } = await api.post(`/incidents/${id}/comments`, { body });
  return data.data.comment;
}

export async function listActivity(id) {
  const { data } = await api.get(`/incidents/${id}/activity`);
  return data.data.activity;
}
