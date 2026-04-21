import client from './client';

export const getWorkspace = (projectId) => client.get(`/projects/${projectId}/workspace`);
export const updateWorkspace = (projectId, data) => client.put(`/projects/${projectId}/workspace`, data);
export const getWorkspaceComments = (projectId) => client.get(`/projects/${projectId}/workspace/comments`);
export const postWorkspaceComment = (projectId, data) => client.post(`/projects/${projectId}/workspace/comments`, data);
