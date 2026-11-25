import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../src/server.js';
import {
  startTestDb, stopTestDb, countTasks, allTasks, clearTasks
} from '../helpers/db.js';
import { seedTasks } from '../fixtures/seed.js';

const BASE_DATE = new Date('2026-11-01T08:00:00.000Z');
const UNKNOWN_ID = new mongoose.Types.ObjectId().toString();

beforeAll(async () => {
  await startTestDb();
});

afterAll(async () => {
  await stopTestDb();
});

beforeEach(async () => {
  await clearTasks();
});

describe('API /api/tasks — TC-I', () => {
  it('TC-I-01 : GET renvoie 200 et un tableau vide', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('TC-I-02 : POST valide renvoie 201, les champs attendus et persiste', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Préparer le rapport', priority: 'medium', description: 'Relire' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Préparer le rapport');
    expect(res.body.priority).toBe('medium');
    expect(res.body.description).toBe('Relire');
    expect(res.body.createdAt).toBeTruthy();
    expect(await countTasks()).toBe(1);

    const [stored] = await allTasks();
    expect(stored.title).toBe('Préparer le rapport');
    expect(stored.priority).toBe('medium');
  });

  it('TC-I-02b : POST sans description renvoie une description vide', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Sans description', priority: 'low' });

    expect(res.status).toBe(201);
    expect(res.body.description).toBe('');
  });

  it('TC-I-03 : POST avec titre vide renvoie 400 sans écriture', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: '   ', priority: 'medium' });

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe('string');
    expect(await countTasks()).toBe(0);
  });

  it('TC-I-04 : POST avec priorité hors liste renvoie 400 sans écriture', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Tâche', priority: 'urgent' });

    expect(res.status).toBe(400);
    expect(await countTasks()).toBe(0);
  });

  it('TC-I-05 : PUT valide renvoie 200 et met à jour les champs', async () => {
    const [task] = await seedTasks([{}]);

    const res = await request(app)
      .put(`/api/tasks/${task._id}`)
      .send({ title: 'Titre modifié', priority: 'high', description: 'Nouvelle description' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Titre modifié');
    expect(res.body.priority).toBe('high');
    expect(res.body.description).toBe('Nouvelle description');

    const [stored] = await allTasks();
    expect(stored.title).toBe('Titre modifié');
  });

  it('TC-I-06 : PUT conserve createdAt et actualise updatedAt (dates serveur)', async () => {
    const [task] = await seedTasks([{}]);

    const res = await request(app)
      .put(`/api/tasks/${task._id}`)
      .send({
        title: 'Titre modifié',
        priority: 'high',
        createdAt: '2020-01-01T00:00:00.000Z',
        updatedAt: '2020-01-01T00:00:00.000Z'
      });

    expect(res.status).toBe(200);

    const [stored] = await allTasks();
    expect(stored.createdAt.toISOString()).toBe(BASE_DATE.toISOString());
    expect(stored.updatedAt.getTime()).toBeGreaterThan(BASE_DATE.getTime());
  });

  it('TC-I-07 : identifiant mal formé donne 400, identifiant inconnu donne 404', async () => {
    const malformed = await request(app)
      .put('/api/tasks/abc')
      .send({ title: 'Tâche', priority: 'low' });
    expect(malformed.status).toBe(400);

    const unknown = await request(app)
      .put(`/api/tasks/${UNKNOWN_ID}`)
      .send({ title: 'Tâche', priority: 'low' });
    expect(unknown.status).toBe(404);
    expect(typeof unknown.body.error).toBe('string');
  });

  it('TC-I-08 : DELETE existant renvoie 204 sans corps et supprime le document', async () => {
    const [task] = await seedTasks([{}]);

    const res = await request(app).delete(`/api/tasks/${task._id}`);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(await countTasks()).toBe(0);
  });

  it('TC-I-09 : DELETE sur un identifiant inconnu renvoie 404', async () => {
    const [task] = await seedTasks([{}]);

    const res = await request(app).delete(`/api/tasks/${UNKNOWN_ID}`);

    expect(res.status).toBe(404);
    expect(typeof res.body.error).toBe('string');
    expect(await countTasks()).toBe(1);
  });

  it('TC-I-10 : JSON mal formé renvoie 400 sans écriture', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title":');

    expect(res.status).toBe(400);
    expect(typeof res.body.error).toBe('string');
    expect(await countTasks()).toBe(0);
  });
});
