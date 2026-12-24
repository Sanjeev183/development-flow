import api from './client';

export async function listServices() {
  const { data } = await api.get('/services');
  return data.data.services;
}

export async function getService(id) {
  const { data } = await api.get(`/services/${id}`);
  return data.data;
}

export async function createService(payload) {
  const { data } = await api.post('/services', payload);
  return data.data.service;
}

export async function updateService(id, payload) {
  const { data } = await api.patch(`/services/${id}`, payload);
  return data.data.service;
}

export async function deleteService(id) {
  const { data } = await api.delete(`/services/${id}`);
  return data;
}
