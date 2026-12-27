import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { randomId } from './ids'

/**
 * Error contract (docs/ARCHITECTURE_DATA_API.md):
 *   { "error": { "code": ..., "message": ..., "requestId": ... } }
 * Never expose stack traces, SQL, or private record contents.
 */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'PAYLOAD_TOO_LARGE'
  | 'INTERNAL'

const STATUS_BY_CODE: Record<ErrorCode, ContentfulStatusCode> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  PAYLOAD_TOO_LARGE: 413,
  INTERNAL: 500,
}

export class HttpError extends Error {
  readonly code: ErrorCode
  readonly status: ContentfulStatusCode

  constructor(code: ErrorCode, message: string) {
    super(message)
    this.name = 'HttpError'
    this.code = code
    this.status = STATUS_BY_CODE[code]
  }
}

export const badRequest = (message = 'The request is not valid.') => new HttpError('VALIDATION_ERROR', message)
export const unauthorized = (message = 'Sign in to continue.') => new HttpError('UNAUTHORIZED', message)
export const forbidden = (message = 'You do not have access to this resource.') => new HttpError('FORBIDDEN', message)
export const notFound = (message = 'Not found.') => new HttpError('NOT_FOUND', message)
export const conflict = (message = 'The request conflicts with the current state.') => new HttpError('CONFLICT', message)

export function errorBody(code: ErrorCode, message: string, requestId?: string) {
  return { error: { code, message, requestId: requestId ?? randomId('req') } }
}
