import axios from 'axios';

const client = axios.create({
  baseURL: 'http://localhost:3001/api',
  timeout: 30000,
});

// Inject JWT token on every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('rops_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('rops_token');
      localStorage.removeItem('rops_user');
      window.location.reload();
    }
    return Promise.reject(err);
  }
);

export default client;
