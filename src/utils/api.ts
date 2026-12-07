/**
 * Unwrap IPC response. Handles both formats:
 * - Wrapped:   { success: true, data: [...] }  →  returns [...]
 * - Direct:    [...]                            →  returns [...]
 */
export function unwrap(res: any, fallback: any = null): any {
  if (res && typeof res === 'object' && 'success' in res) {
    return res.data ?? fallback;
  }
  return res ?? fallback;
}
