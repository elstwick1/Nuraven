/* NURAVEN — client session state (single source for the signed-in user) */
const listeners = []
export const session = { user: null }

export function currentUser() {
  return session.user
}

export function setUser(user) {
  session.user = user
  for (const fn of listeners) {
    try { fn(user) } catch { /* listener errors must not break state updates */ }
  }
}

export function onUserChange(fn) {
  listeners.push(fn)
  return () => {
    const i = listeners.indexOf(fn)
    if (i >= 0) listeners.splice(i, 1)
  }
}
