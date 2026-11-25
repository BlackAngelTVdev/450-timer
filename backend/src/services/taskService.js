import Task from '../models/task.js';

export async function listTasks() { return Task.find({}).lean(); }

export async function getTaskById(id) { return Task.findById(id).lean(); }

export async function createTask(data) { const doc = new Task(data); return doc.save(); }

export async function updateTask(id, data) {
  return Task.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
}

export async function deleteTask(id) { return Task.findByIdAndDelete(id).lean(); }
