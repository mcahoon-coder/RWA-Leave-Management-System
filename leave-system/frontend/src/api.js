import axios from 'axios';
const api = axios.create({ baseURL: '/api' });
export function setToken(token) { api.defaults.headers.common['Authorization'] = token ? `Bearer ${token}` : ''; }
export default api;
