import client from './client';
export const getNotifications = (params) => client.get('/notifications', { params });
export const markRead = (id) => client.patch(`/notifications/${id}/read`);
export const markAllRead = () => client.post('/notifications/read-all');
export const getUnreadCount = () => client.get('/notifications/unread-count');
