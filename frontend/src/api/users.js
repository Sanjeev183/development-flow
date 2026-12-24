import api from './client';

export async function listUsers() {
  const { data } = await api.get('/users');
  return data.data.users;
}

export async function updateUser(id, payload) {
  const { data } = await api.patch(`/users/${id}`, payload);
  return data.data.user;
}

export async function updateUserRole(id, role) {
  const { data } = await api.patch(`/users/${id}/role`, { role });
  return data.data.user;
}

export async function createUser(payload) {
  const { data } = await api.post('/users', payload);
  return data.data.user;
}
