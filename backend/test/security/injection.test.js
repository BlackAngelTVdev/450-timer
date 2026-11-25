import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../src/server.js';
import {
  startTestDb, stopTestDb, allTasks, clearTasks
} from '../helpers/db.js';
import { seedTasks } from '../fixtures/seed.js';

const BASE_DATE = new Date('2026-11-01T08:00:00.000Z');
const OTHER_ID = new mongoose.Types.ObjectId().toString();

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearTasks();
});

/** Une trace de pile ne doit jamais apparaître dans une réponse d'erreur. */
function exposesStack(body) {
  return /at .*\.js:\d+/.test(JSON.stringify(body ?? {}));
}

describe('TC-S-01 — entrée invalide rejetée sans modification des données', () => {
  it('refuse les données invalides sans rien écrire en base', async () => {
    await seedTasks([{}]);
    const before = await allTasks();

    const invalidPayloads = [
      {},
      { title: '   ', priority: 'medium' },
      { title: 'Tâche', priority: 'DROP TABLE tasks' },
      { title: { $ne: null }, priority: 'low' },
      { title: ['a'], priority: 'low' },
      { title: 'Tâche', priority: { $ne: null } }
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app).post('/api/tasks').send(payload);
      expect(res.status).toBe(400);
      expect(typeof res.body.error).toBe('string');
      expect(exposesStack(res.body)).toBe(false);
    }

    expect(await allTasks()).toEqual(before);
  });

  it('ignore les champs serveur injectés lors d\'un PUT', async () => {
    const [task] = await seedTasks([{}]);
    const before = await allTasks();

    const res = await request(app)
      .put(`/api/tasks/${task._id}`)
      .send({
        title: 'Titre modifié',
        priority: 'high',
        description: 'Contenu',
        _id: OTHER_ID,
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2020-01-01T00:00:00.000Z',
        isAdmin: true
      });

    expect(res.status).toBe(200);

    const [stored] = await allTasks();
    expect(stored._id.toString()).toBe(task._id.toString());
    expect(stored.createdAt.toISOString()).toBe(BASE_DATE.toISOString());
    expect(stored.updatedAt.getTime()).toBeGreaterThan(BASE_DATE.getTime());
    expect(stored.isAdmin).toBeUndefined();
    expect(stored.title).toBe('Titre modifié');
    expect(before).toHaveLength(1);
  });
});
