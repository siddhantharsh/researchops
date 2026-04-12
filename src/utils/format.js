export function timeAgo(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function formatBytes(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function truncateHash(hash) {
  if (!hash) return '—';
  return `${hash.substring(0, 12)}...`;
}

export function formatEventType(type) {
  const map = {
    'project.created': 'Project Created',
    'project.archived': 'Project Archived',
    'member.added': 'Member Added',
    'member.removed': 'Member Removed',
    'artifact.created': 'Artifact Uploaded',
    'artifact.version.uploaded': 'New Version Uploaded',
    'artifact.version.added_to_locked_stage': 'Version Added to Locked Stage',
    'stage.transition.requested': 'Stage Transition Requested',
    'stage.transition.approved': 'Stage Transition Approved',
    'stage.transition.rejected': 'Stage Transition Rejected',
    'review.started': 'Review Started',
    'review.approved': 'Review Approved',
    'review.revision_requested': 'Revision Requested',
    'review.rejected': 'Review Rejected',
    'comment.added': 'Comment Added',
    'comment.resolved': 'Comment Resolved',
  };
  return map[type] || type;
}

export function eventDotColor(type) {
  if (type.startsWith('artifact')) return '#0D9488'; // teal
  if (type.startsWith('stage') && type.includes('approved')) return '#059669'; // green
  if (type.startsWith('stage') && type.includes('rejected')) return '#DC2626'; // red
  if (type.startsWith('stage')) return '#F59E0B'; // amber
  if (type.startsWith('review')) return '#6366F1'; // indigo
  return '#9CA3AF'; // gray
}
