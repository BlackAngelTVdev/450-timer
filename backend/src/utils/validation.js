export const PRIORITIES = ['low', 'medium', 'high'];

/**
 * Valide un payload de création ou de remplacement de tâche (CR-2).
 * Contrat : `{ ok: true, value }` ou `{ ok: false, error }`.
 * `value` ne contient que les champs autorisés, ce qui empêche un client de
 * fournir `_id`, `createdAt` ou `updatedAt`.
 */
export function validateTaskPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, error: 'le corps de la requête doit être un objet' };
  }

  const { title, priority, description } = payload;

  if (typeof title !== 'string' || title.trim().length === 0) {
    return { ok: false, error: 'le titre est obligatoire' };
  }

  if (!PRIORITIES.includes(priority)) {
    return { ok: false, error: 'la priorité doit être low, medium ou high' };
  }

  if (description !== undefined && description !== null && typeof description !== 'string') {
    return { ok: false, error: 'la description doit être une chaîne de caractères' };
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
