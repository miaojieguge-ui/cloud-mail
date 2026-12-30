export const MAILBOX_LIST_ROUTES = Object.freeze({ inbox: 'email', sent: 'send', starred: 'star', 'all-mail': 'all-email' })
export const MAILBOX_LABELS = Object.freeze({ inbox: 'inbox', sent: 'sent', starred: 'starred', 'all-mail': 'allMail' })

export function mailboxFromRoute(route) {
  if (route.name === 'content') {
    const mailbox = route.params?.mailbox
    return Object.hasOwn(MAILBOX_LIST_ROUTES, mailbox) ? mailbox : null
  }
  return Object.keys(MAILBOX_LIST_ROUTES).find(key => MAILBOX_LIST_ROUTES[key] === route.name) || null
}

export function hasSelectedMessage(selection, mailbox, owner) {
  return Boolean(owner && selection?.email?.emailId && selection.mailbox === mailbox && selection.owner === owner)
}

export function clampMailboxWidth(width, availableWidth) {
  const maximum = Math.max(270, Math.min(540, Math.floor(availableWidth * 0.48)))
  const numeric = Number(width)
  return Math.min(maximum, Math.max(270, Number.isFinite(numeric) ? numeric : 360))
}
