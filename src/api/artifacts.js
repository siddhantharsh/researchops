import client from './client';
export const getArtifacts = (projectId, params) => client.get(`/projects/${projectId}/artifacts`, { params });
export const getArtifact = (id) => client.get(`/artifacts/${id}`);
export const createArtifact = (projectId, formData) => client.post(`/projects/${projectId}/artifacts`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const uploadVersion = (artifactId, formData) => client.post(`/artifacts/${artifactId}/versions`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const getProvenance = (id) => client.get(`/artifacts/${id}/provenance`);
export const downloadVersion = (id, v) => `http://localhost:3001/api/artifacts/${id}/versions/${v}/download`;
export const updateArtifact = (id, data) => client.patch(`/artifacts/${id}`, data);
export const getVersionDiff = (artifactId, v1, v2) => client.get(`/artifacts/${artifactId}/versions/diff`, { params: { v1, v2 } });
