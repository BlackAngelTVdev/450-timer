<template>
  <main class="container">
    <header class="header"><h1>TaskTimer</h1></header>

    <section class="card">
      <h2>Nouvelle tâche</h2>
      <div class="form-row">
        <input v-model="form.title" placeholder="Titre…" aria-label="Titre de la tâche" />
        <select v-model="form.priority" aria-label="Priorité">
          <option value="low">Faible</option>
          <option value="medium">Moyenne</option>
          <option value="high">Élevée</option>
        </select>
      </div>
      <div class="form-row">
        <textarea v-model="form.description" placeholder="Description…" aria-label="Description" rows="2"></textarea>
      </div>
      <button class="btn-primary" :disabled="saving" @click="createTask">+ Ajouter une tâche</button>
      <div v-if="error" id="errors" class="error">Erreur : {{ error }}</div>
    </section>

    <section class="list">
      <h2>Tâches</h2>
      <div v-if="loadError" class="error">Erreur : {{ loadError }}</div>
      <ul v-if="tasks.length">
        <li v-for="task in tasks" :key="task._id" class="item">
          <template v-if="editId === task._id">
            <div class="form-row">
              <input v-model="edit.title" aria-label="Titre de la tâche à modifier" />
              <select v-model="edit.priority" aria-label="Priorité de la tâche à modifier">
                <option value="low">Faible</option>
                <option value="medium">Moyenne</option>
                <option value="high">Élevée</option>
              </select>
            </div>
            <div class="form-row">
              <textarea v-model="edit.description" aria-label="Description de la tâche à modifier" rows="2"></textarea>
            </div>
            <div class="actions">
              <button class="btn-primary" @click="saveEdit(task)">Enregistrer</button>
              <button class="btn-secondary" @click="cancelEdit">Annuler</button>
            </div>
            <div v-if="rowError.id === task._id" class="error">Erreur : {{ rowError.message }}</div>
          </template>
          <template v-else>
            <div>
              <span class="title">{{ task.title }} <small class="priority">[{{ priorityLabel(task.priority) }}]</small></span>
              <p v-if="task.description" class="desc">{{ task.description }}</p>
            </div>
            <div class="actions">
              <button class="btn-primary" @click="startEdit(task)">Modifier</button>
              <button class="btn-danger" @click="deleteTask(task)">Supprimer</button>
            </div>
            <div v-if="rowError.id === task._id" class="error">Erreur : {{ rowError.message }}</div>
          </template>
        </li>
      </ul>
      <p v-else class="empty">Aucune tâche pour le moment.</p>
    </section>
  </main>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const API = '/api/tasks'
const PRIORITY_LABELS = { low: 'Faible', medium: 'Moyenne', high: 'Élevée' }

const tasks = ref([])
const error = ref('')
const loadError = ref('')
// CR-6 : l'erreur d'une ligne (modification, suppression) s'affiche dans cette
// ligne, sous les actions concernées, et non au-dessus de la liste.
const rowError = ref({ id: null, message: '' })
const saving = ref(false)
const form = ref({ title: '', priority: 'medium', description: '' })
const editId = ref(null)
const edit = ref({ title: '', priority: 'medium', description: '' })

function priorityLabel(priority) {
  return PRIORITY_LABELS[priority] || '—'
}

async function loadTasks() {
  try {
    const res = await fetch(API)
    if (!res.ok) throw new Error('load failed')
    tasks.value = await res.json()
    loadError.value = ''
  } catch (e) {
    loadError.value = 'impossible de charger les tâches'
  }
}

async function createTask() {
  error.value = ''
  if (!form.value.title.trim()) {
    error.value = 'le titre est obligatoire'
    return
  }

  saving.value = true
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.value.title,
        priority: form.value.priority,
        description: form.value.description
      })
    })
    const payload = await res.json().catch(() => ({}))
    if (!res.ok) {
      // CR-4 : message visible, saisie conservée, liste inchangée
      error.value = payload.error || 'la création a échoué'
      return
    }
    tasks.value = [payload, ...tasks.value]
    form.value = { title: '', priority: 'medium', description: '' }
  } catch (e) {
    error.value = 'impossible de joindre le serveur'
  } finally {
    saving.value = false
  }
}

function startEdit(task) {
  rowError.value = { id: null, message: '' }
  editId.value = task._id
  edit.value = { title: task.title, priority: task.priority, description: task.description || '' }
}

function cancelEdit() {
  rowError.value = { id: null, message: '' }
  editId.value = null
  edit.value = { title: '', priority: 'medium', description: '' }
}

async function saveEdit(task) {
  rowError.value = { id: null, message: '' }
  if (!edit.value.title.trim()) {
    rowError.value = { id: task._id, message: 'le titre est obligatoire' }
    return
  }

  try {
    // B-09 : l'identifiant MongoDB de la tâche, et non son index dans la liste
    const res = await fetch(`${API}/${task._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(edit.value)
    })
    const payload = await res.json().catch(() => ({}))
    if (!res.ok) {
      rowError.value = { id: task._id, message: payload.error || 'la modification a échoué' }
      return
    }
    const index = tasks.value.findIndex((item) => item._id === task._id)
    if (index !== -1) tasks.value[index] = payload
    editId.value = null
  } catch (e) {
    rowError.value = { id: task._id, message: 'impossible de joindre le serveur' }
  }
}

async function deleteTask(task) {
  rowError.value = { id: null, message: '' }
  try {
    // B-10 : méthode DELETE (le GET ne supprimait rien)
    const res = await fetch(`${API}/${task._id}`, { method: 'DELETE' })
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}))
      rowError.value = { id: task._id, message: payload.error || 'la suppression a échoué' }
      return
    }
    tasks.value = tasks.value.filter((item) => item._id !== task._id)
  } catch (e) {
    rowError.value = { id: task._id, message: 'impossible de joindre le serveur' }
  }
}

onMounted(loadTasks)
</script>

<style>
:root { --blue: #007BFF; --blue-dark: #0056b3; --danger: #dc3545; --muted: #6c757d; --bg: #f8fafc; --border: #dee2e6; }
* { box-sizing: border-box }
body { margin: 0; background: var(--bg); color: #000 }
.container { max-width: 900px; margin: 0 auto; padding: 24px; font-family: Arial, Helvetica, sans-serif; font-size: 14px; color: #000 }
.header { background: var(--blue); color: #fff; padding: 16px; border-radius: 12px; margin-bottom: 16px }
.card, .list { background: #fff; color: #000; border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin: 16px 0 }
.form-row { display: flex; gap: 12px; align-items: center; margin-bottom: 8px; width: 100% }
input, select, textarea, button { font-family: inherit; font-size: 14px }
.form-row input, .form-row select, .form-row textarea { padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; width: 100% }
.btn-primary { background: var(--blue); color: #fff; border: 0; border-radius: 8px; padding: 10px 14px; cursor: pointer }
.btn-primary:hover { background: var(--blue-dark) }
.btn-secondary { background: #e9ecef; color: #000; border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; cursor: pointer }
.btn-danger { background: transparent; color: var(--danger); border: 1px solid var(--danger); border-radius: 8px; padding: 8px 12px; cursor: pointer }
.error { color: #c1121f; background: #ffeef0; border-radius: 8px; padding: 8px 12px; margin-top: 8px }
.list .item { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; background: #fff; color: #000; border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; margin-bottom: 10px }
.list .item .error { width: 100% }
.title { font-weight: 600 } .actions { display: flex; gap: 8px } .empty { color: var(--muted); font-style: italic }
.desc { margin: 6px 0 0; color: #333 }
</style>
