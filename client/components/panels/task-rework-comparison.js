/* Read-only prototype for #1521. Not wired into the production approval card.
   The caller supplies its current approval and the existing authorized context. */
(function (global) {
  'use strict';
  const esc = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
  function html(context, approval, artifacts = []) {
    if (approval?.action !== 'review' || typeof approval.id !== 'string' || !approval.id ||
        typeof approval.artifactVersionId !== 'string' || !approval.artifactVersionId ||
        context?.approvalId !== approval.id || context.artifactVersionId !== approval.artifactVersionId ||
        context.requirementTimeline?.executionContextIncluded !== true) return '';
    const rows = context.requirementTimeline.rows;
    const notes = (Array.isArray(rows) ? rows : []).filter(row => row?.kind === 'rework' &&
      typeof row.text === 'string' && row.text.trim());
    if (!notes.length) return '';
    const versions = new Map((Array.isArray(artifacts) ? artifacts : []).filter(artifact =>
      artifact?.taskId === context.task?.id && typeof artifact.id === 'string' &&
      Number.isSafeInteger(artifact.seq) && artifact.seq > 0).map(artifact => [artifact.id, artifact.seq]));
    return '<section class="tfd-rework-comparison" aria-label="此前退回意见" data-review-subject="' +
      esc(approval.artifactVersionId) + '"><h5>此前退回意见</h5>' +
      '<p>对照原意见，逐项核对下方本次交付。</p><ol>' + notes.map(row => {
        const date = typeof row.at === 'string' ? new Date(row.at) : null;
        const time = date && Number.isFinite(date.getTime()) ? '<time datetime="' + esc(row.at) + '">' +
          esc(date.toLocaleString()) + '</time>' : '';
        const version = versions.get(row.artifactVersionId);
        return '<li' + (typeof row.artifactVersionId === 'string' ?
          ' data-rejected-artifact="' + esc(row.artifactVersionId) + '"' : '') + '>' +
          (version ? '<b>退回的交付 v' + version + '</b> ' : '') +
          time + '<p data-user-content>' + esc(row.text) + '</p></li>';
      }).join('') + '</ol></section>';
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {html};
  else global.TaskReworkComparison = {html};
})(typeof window === 'undefined' ? globalThis : window);
