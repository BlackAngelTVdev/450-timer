import mongoose from 'mongoose';
import { PRIORITIES } from '../utils/validation.js';

const TaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: (value) => typeof value === 'string' && value.trim().length > 0,
      message: 'title must not be empty'
    }
  },
  description: { type: String, default: '' },
  priority: { type: String, required: true, enum: PRIORITIES },
  createdAt: { type: Date, default: Date.now, immutable: true },
  updatedAt: { type: Date, default: Date.now },
  dueDate: { type: Date }
}, { collection: 'tasks' });

// CR-5 : createdAt est fixé à la création et ne change plus, updatedAt est
// actualisé par le serveur à chaque modification réussie.
TaskSchema.pre('save', function (next) {
  if (!this.isNew) this.updatedAt = new Date();
  next();
});

TaskSchema.pre('findOneAndUpdate', function (next) {
  this.set({ updatedAt: new Date() });
  next();
});

export default mongoose.model('Task', TaskSchema);
