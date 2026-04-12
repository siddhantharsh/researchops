import client from './client';
export const getStages = (projectId) => client.get(`/projects/${projectId}/stages`);
export const getTransitions = (projectId) => client.get(`/projects/${projectId}/stage-transitions`);
export const requestTransition = (projectId, data) => client.post(`/projects/${projectId}/stage-transitions`, data);
export const approveTransition = (projectId, rid) => client.post(`/projects/${projectId}/stage-transitions/${rid}/approve`);
export const rejectTransition = (projectId, rid, data) => client.post(`/projects/${projectId}/stage-transitions/${rid}/reject`, data);
