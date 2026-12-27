declare global {
  interface Env {
    DB: D1Database
    /** Set to '1' only after the owner approves public sign-up. */
    ALLOW_REGISTRATION?: string
    /** Set to '1' to make the very first registered account an admin (founder bootstrap). */
    BOOTSTRAP_FIRST_USER_ADMIN?: string
    /** Optional: display label shown by /api/health. */
    ENVIRONMENT_NAME?: string
  }
}

export type AppEnv = { Bindings: Env }

export type Role = 'learner' | 'editor' | 'reviewer' | 'admin'

/** Roles allowed to author/edit content. */
export const EDITOR_ROLES: Role[] = ['editor', 'admin']
/** Roles allowed to record a review decision and publish. */
export const REVIEWER_ROLES: Role[] = ['reviewer', 'admin']

export {}
