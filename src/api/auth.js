import client from './client';
export const login = (email, password) => client.post('/auth/login', { email, password });
export const signup = (data) => client.post('/auth/signup', data);
export const getMe = () => client.get('/auth/me');
export const getUsers = () => client.get('/users');
export const getStats = () => client.get('/auth/stats');
