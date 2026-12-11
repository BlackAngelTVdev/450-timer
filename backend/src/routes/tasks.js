import express from 'express';
import mongoose from 'mongoose';
import * as service from '../services/taskService.js';
import { validateTaskPayload } from '../utils/validation.js';
const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const tasks = await service.listTasks();
    res.json(tasks);
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'identifiant de tâche invalide' });
    const task = await service.getTaskById(req.params.id);
    res.json(task);
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  const validation = validateTaskPayload(req.body);
  if (!validation.ok) return res.status(400).json({ error: validation.error });
  try {
    const created = await service.createTask(validation.value);
    res.status(201).json(created);
  } catch (e) { return res.status(500).json({ error: 'la création a échoué' }); }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'identifiant de tâche invalide' });
    const validation = validateTaskPayload(req.body);
    if (!validation.ok) return res.status(400).json({ error: validation.error });
    const updated = await service.updateTask(req.params.id, validation.value);
    if (!updated) return res.status(404).json({ error: 'tâche introuvable' });
    res.json(updated);
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'identifiant de tâche invalide' });
    const deleted = await service.deleteTask(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'tâche introuvable' });
    res.status(204).send();
  } catch (e) { next(e); }
});

export default router;
