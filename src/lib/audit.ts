import { newId } from './ids'

/**
 * Audit trail. metadata must never contain journal bodies, passwords, tokens,
 * or other private record contents — only small identifiers and decisions.
 */
export async function audit(
  db: D1Database,
  entry: {
    actorUserId?: string | null
    action: string
    entityType: string
    entityId?: string | null
    metadata?: Record<string, string | number | boolean | null>
  },
): Promise<void> {
  try {
    await db
      .prepare(
        'INSERT INTO audit_events (id, actor_user_id, action, entity_type, entity_id, metadata_json) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .bind(
        newId(),
        entry.actorUserId ?? null,
        entry.action,
        entry.entityType,
        entry.entityId ?? null,
        JSON.stringify(entry.metadata ?? {}),
      )
      .run()
  } catch {
    // Audit failure must not break the user request; documented as best-effort in SECURITY.md.
  }
}
