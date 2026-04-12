import client from './client';
export const createReview = (artifactId, v, data) => client.post(`/artifacts/${artifactId}/versions/${v}/reviews`, data);
export const getVersionReviews = (artifactId, v) => client.get(`/artifacts/${artifactId}/versions/${v}/reviews`);
export const getReview = (id) => client.get(`/reviews/${id}`);
export const updateReviewStatus = (id, data) => client.patch(`/reviews/${id}`, data);
export const addComment = (reviewId, data) => client.post(`/reviews/${reviewId}/comments`, data);
export const editComment = (commentId, data) => client.patch(`/comments/${commentId}`, data);
export const resolveComment = (commentId) => client.post(`/comments/${commentId}/resolve`);
export const replyToComment = (commentId, data) => client.post(`/comments/${commentId}/replies`, data);
