// Keep the existing mail API contract and omit UI / database-only metadata.
export function copyComposeForm(form) {
  return {
    sendEmail: form.sendEmail || '',
    receiveEmail: [...(form.receiveEmail || [])],
    ccEmail: [...(form.ccEmail || [])],
    bccEmail: [...(form.bccEmail || [])],
    accountId: form.accountId ?? -1,
    name: form.name || '',
    subject: form.subject || '',
    content: form.content || '',
    sendType: form.sendType || '',
    manyType: form.manyType || 'together',
    text: form.text || '',
    emailId: form.emailId || 0,
    attachments: (form.attachments || []).map(({content, filename, size, contentType}) => ({content, filename, size, contentType})),
    draftId: form.draftId ?? null,
  }
}

export function hasMessageBody(html) {
  const value = String(html || '')
  if (/<(?:img|table|hr|video|audio)\b/i.test(value)) return true
  return !!value.replace(/<[^>]*>/g, '').replace(/&nbsp;|&#160;|&#x[aA]0;/gi, '').replace(/[\u00A0\u200B\uFEFF]/g, '').trim()
}

export function hasDraftContents(form) {
  return !!(form.subject?.trim() || hasMessageBody(form.content) ||
    form.receiveEmail?.length || form.ccEmail?.length || form.bccEmail?.length || form.attachments?.length)
}

// Session-local attachment identity avoids serializing multi-megabyte base64 strings
// again on every keystroke. A changed attachment payload receives a new token.
const attachmentTokens = new WeakMap()
let nextAttachmentToken = 0
function attachmentToken(item) {
  const previous = attachmentTokens.get(item)
  if (previous && previous.content === item.content) return previous.token
  const record = {content:item.content,token:++nextAttachmentToken}
  attachmentTokens.set(item,record)
  return record.token
}

export function composeFingerprint(form) {
  const snapshot = copyComposeForm(form)
  delete snapshot.draftId
  // Derived plain-text content may change as TinyMCE initializes; compare the actual HTML.
  delete snapshot.text
  snapshot.attachments = (form.attachments || []).map(item => ({
    filename:item.filename, size:item.size, contentType:item.contentType, token:attachmentToken(item),
  }))
  return JSON.stringify(snapshot)
}

// TinyMCE normalizes prefilled HTML without changing its visible content.
// Update only the matching content in a saved/initial fingerprint, never other fields.
export function normalizeFingerprintContent(fingerprint, previous, normalized) {
  if (!fingerprint) return fingerprint
  try {
    const fields = JSON.parse(fingerprint)
    if (fields.content !== previous) return fingerprint
    fields.content = normalized
    return JSON.stringify(fields)
  } catch { return fingerprint }
}

export function escapeMailText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]))
}

export function quotePlainText(text) {
  return '<pre style="font-family:inherit;word-break:break-word;white-space:pre-wrap;margin:0">' + escapeMailText(text) + '</pre>'
}

export function draftMatches(draft, query) {
  const value = query.trim().toLowerCase()
  if (!value) return true
  return [draft.subject, draft.text, draft.sendEmail, ...(draft.receiveEmail || []), ...(draft.ccEmail || []), ...(draft.bccEmail || [])]
    .some(part => String(part || '').toLowerCase().includes(value))
}

export function canPreviewAttachment(attachment) {
  return /^image\/(png|jpeg|gif|webp|bmp)$/i.test(attachment?.contentType || '')
}
