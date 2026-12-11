import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import dotenv from 'dotenv';
import tasksRouter from './routes/tasks.js';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/api/tasks', tasksRouter);

// Contrat API : une erreur interne donne 500, une requête mal formée (JSON
// invalide par exemple) donne 400. Toute réponse d'erreur contient `error`.
app.use((err, req, res, next) => {
  console.error('[ERROR]', err?.message);
  const status = err?.status || err?.statusCode || 500;
  const message = status >= 500 ? 'erreur interne du serveur' : (err?.message || 'requête invalide');
  return res.status(status).json({ error: message });
});

export default app;
