export const PRIORITIES = ['low', 'medium', 'high'];

/**
 * Valide un payload de création ou de remplacement de tâche (CR-2).
 * Contrat : `{ ok: true, value }` ou `{ ok: false, error }`.
 * `value` ne contient que les champs autorisés, ce qui empêche un client de
 * fournir `_id`, `createdAt` ou `updatedAt`.
 */
export function validateTaskPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'payload must be an object' };
  }

  const { title, priority, description } = payload;

  if (typeof title !== 'string' || title.trim().length === 0) {
    return { ok: false, error: 'title is required' };
  }

  if (!PRIORITIES.includes(priority)) {
    return { ok: false, error: 'priority must be low, medium or high' };
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    return { ok: false, error: 'description must be a string' };
  }

  return {
    ok: true,
    value: {
      title: title.trim(),
      priority,
      description: typeof description === 'string' ? description : ''
    }
  };
}
