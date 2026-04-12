import client from './client';
export const getTimeline = (projectId, params) => client.get(`/projects/${projectId}/timeline`, { params });
export const getEvent = (id) => client.get(`/events/${id}`);
export const verifyChain = (projectId) => client.post(`/projects/${projectId}/timeline/verify`);
export const getCompliance = (projectId) => client.get(`/projects/${projectId}/compliance`);
