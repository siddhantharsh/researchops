import client from './client';

export const triggerAuditExport = (projectId, data) =>
  client.post(`/projects/${projectId}/audit-export`, data);

export const getAuditExports = (projectId) =>
  client.get(`/projects/${projectId}/audit-exports`);

export const getAuditExport = (packageId) =>
  client.get(`/audit-exports/${packageId}`);

export const getAuditDownloadUrl = (packageId) =>
  `http://localhost:3001/api/audit-exports/${packageId}/download`;
