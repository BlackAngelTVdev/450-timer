import { describe, it, expect } from 'vitest';
import { validateTaskPayload } from '../../src/utils/validation.js';

/**
 * Tests unitaires de la validation (CR-2) — aucune I/O : ni base, ni réseau, ni DOM.
 * Contrat attendu de `validateTaskPayload` : `{ ok: true }` ou `{ ok: false, error: string }`.
 */
describe('validateTaskPayload — TC-U', () => {
  it('TC-U-01 : accepte un titre non vide et une priorité valide', () => {
    const result = validateTaskPayload({
      title: 'Préparer le rapport',
      priority: 'medium',
      description: 'Relire les annexes'
    });
    expect(result.ok).toBe(true);
  });

  it('TC-U-02 : refuse un titre absent', () => {
    const result = validateTaskPayload({ priority: 'low' });
    expect(result.ok).toBe(false);
    expect(typeof result.error).toBe('string');
  });

  it('TC-U-03 : refuse un titre composé uniquement d\'espaces', () => {
    const result = validateTaskPayload({ title: '   ', priority: 'high' });
    expect(result.ok).toBe(false);
  });

  it('TC-U-04 : refuse une priorité hors de la liste low/medium/high', () => {
    const result = validateTaskPayload({ title: 'Tâche', priority: 'urgent' });
    expect(result.ok).toBe(false);
  });

  it('TC-U-05 : refuse une priorité absente', () => {
    const result = validateTaskPayload({ title: 'Tâche' });
    expect(result.ok).toBe(false);
  });

  it('TC-U-06 : accepte une description absente ou vide', () => {
    expect(validateTaskPayload({ title: 'Tâche', priority: 'low' }).ok).toBe(true);
    expect(validateTaskPayload({ title: 'Tâche', priority: 'high', description: '' }).ok).toBe(true);
  });
});
