import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod = null;

/**
 * Démarre une instance MongoDB éphémère, connecte Mongoose dessus et vérifie
 * qu'on n'est jamais sur la base de démonstration `tasktimer`.
 * Utilise le binaire local (MONGOMS_SYSTEM_BINARY) : aucun téléchargement.
 */
export async function startTestDb() {
  mongod = await MongoMemoryServer.create({
    instance: { dbName: 'tasktimer_test' }
  });
  const uri = mongod.getUri('tasktimer_test');

  const dbName = new URL(uri).pathname.replace(/^\//, '');
  if (dbName !== 'tasktimer_test') {
    throw new Error(`URI de test inattendue : ${uri}`);
  }

  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.db.dropDatabase();
}

export async function stopTestDb() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
  mongod = null;
}

export function tasksCollection() {
  return mongoose.connection.db.collection('tasks');
}

export async function clearTasks() {
  await tasksCollection().deleteMany({});
}

export async function countTasks() {
  return tasksCollection().countDocuments();
}

export async function allTasks() {
  return tasksCollection().find({}).sort({ _id: 1 }).toArray();
}
