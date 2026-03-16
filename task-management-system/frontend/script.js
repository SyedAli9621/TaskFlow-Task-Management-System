const API = 'http://localhost:5000/api';

// ─── State ───────────────────────────────────────────────────────────────────
let allTasks = [];
let currentFilter = 'all';
let editingId = null;

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  bindEvents();
});

// ─── API Helpers ──────────────────────────────────────────────────────────────
async function api(path, opts = {}) {
  try {
    const res = await fetch(`${API}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (res.status === 204) return null;
    return await res.json();
  } catch (err) {
    toast('Connection error — is the backend running?', 'error');
    throw err;
  }
}

// ─── Load & Render ────────────────────────────────────────────────────────────
async function loadTasks() {
  try {
    allTasks = await api('/tasks');
    updateStats();
    renderTasks();
  } catch (_) {}
}

function renderTasks() {
  const search = document.getElementById('searchInput').value.toLowerCase();
  const priorityF = document.getElementById('priorityFilter').value;

  let tasks = allTasks.filter(t => {
    const matchStatus = currentFilter === 'all' || t.status === currentFilter;
    const matchPriority = !priorityF || t.priority === priorityF;
    const matchSearch = !search
      || t.title.toLowerCase().includes(search)
      || (t.description || '').toLowerCase().includes(search);
    return matchStatus && matchPriority && matchSearch;
  });

  const grid = document.getElementById('taskGrid');
  const empty = document.getElementById('emptyState');

  if (!tasks.length) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  grid.innerHTML = tasks.map((t, i) => taskCard(t, i)).join('');
}

function taskCard(t, i) {
  const overdue = t.deadline && new Date(t.deadline) < new Date() && t.status !== 'completed';
  const dl = t.deadline ? new Date(t.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  return `
    <div class="task-card priority-${t.priority} status-${t.status}"
         style="animation-delay:${i * 0.04}s"
         onclick="openEdit(${t.id})">
      <div class="task-card-top">
        <h3 class="task-title">${escHtml(t.title)}</h3>
        <div class="task-actions" onclick="event.stopPropagation()">
          <button class="action-btn" title="Edit" onclick="openEdit(${t.id})">✎</button>
          <button class="action-btn delete" title="Delete" onclick="deleteTask(${t.id})">✕</button>
        </div>
      </div>
      ${t.description ? `<p class="task-desc">${escHtml(t.description)}</p>` : ''}
      <div class="task-meta">
        <div class="task-tags">
          <span class="tag tag-priority-${t.priority}">${capitalize(t.priority)}</span>
          <span class="tag tag-status-${t.status}">${statusLabel(t.status)}</span>
        </div>
        ${dl ? `<span class="task-deadline ${overdue ? 'overdue' : ''}">
          ${overdue ? '⚠ ' : ''}${dl}
        </span>` : ''}
      </div>
    </div>`;
}

// ─── Stats ────────────────────────────────────────────────────────────────────
function updateStats() {
  const total     = allTasks.length;
  const pending   = allTasks.filter(t => t.status === 'pending').length;
  const inProg    = allTasks.filter(t => t.status === 'in_progress').length;
  const completed = allTasks.filter(t => t.status === 'completed').length;

  setBadge('all', total);
  setBadge('pending', pending);
  setBadge('in_progress', inProg);
  setBadge('completed', completed);

  const pct = total ? Math.round((completed / total) * 100) : 0;
  document.getElementById('stat-pct').textContent = `${pct}%`;

  const circ = 150.8;
  document.getElementById('ring-fill').style.strokeDashoffset = circ - (circ * pct / 100);

  // Header subtitle
  const titles = { all: 'All Tasks', pending: 'Pending', in_progress: 'In Progress', completed: 'Completed' };
  document.getElementById('pageTitle').textContent = titles[currentFilter];
  document.getElementById('pageSub').textContent = `${total} task${total !== 1 ? 's' : ''} total • ${completed} completed`;
}

function setBadge(key, val) {
  const el = document.getElementById(`badge-${key}`);
  if (el) el.textContent = val;
}

// ─── Modal ────────────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById('openModal').addEventListener('click', openCreate);
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('cancelModal').addEventListener('click', closeModal);
  document.getElementById('saveTask').addEventListener('click', saveTask);
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      updateStats();
      renderTasks();
    });
  });

  document.getElementById('searchInput').addEventListener('input', renderTasks);
  document.getElementById('priorityFilter').addEventListener('change', renderTasks);
}

function openCreate() {
  editingId = null;
  document.getElementById('modalTitle').textContent = 'New Task';
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDesc').value = '';
  document.getElementById('taskDeadline').value = '';
  document.getElementById('taskPriority').value = 'medium';
  document.getElementById('statusGroup').style.display = 'none';
  document.getElementById('modalOverlay').classList.add('open');
  setTimeout(() => document.getElementById('taskTitle').focus(), 100);
}

function openEdit(id) {
  const task = allTasks.find(t => t.id === id);
  if (!task) return;
  editingId = id;
  document.getElementById('modalTitle').textContent = 'Edit Task';
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskDesc').value = task.description || '';
  document.getElementById('taskDeadline').value = task.deadline || '';
  document.getElementById('taskPriority').value = task.priority;
  document.getElementById('taskStatus').value = task.status;
  document.getElementById('statusGroup').style.display = 'block';
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────
async function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  if (!title) {
    document.getElementById('taskTitle').focus();
    return;
  }

  const payload = {
    title,
    description: document.getElementById('taskDesc').value.trim(),
    deadline: document.getElementById('taskDeadline').value || null,
    priority: document.getElementById('taskPriority').value,
  };

  if (editingId) {
    payload.status = document.getElementById('taskStatus').value;
    await api(`/tasks/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
    toast('Task updated', 'success');
  } else {
    await api('/tasks', { method: 'POST', body: JSON.stringify(payload) });
    toast('Task created', 'success');
  }

  closeModal();
  await loadTasks();
}

async function deleteTask(id) {
  const task = allTasks.find(t => t.id === id);
  if (!confirm(`Delete "${task?.title}"?`)) return;
  await api(`/tasks/${id}`, { method: 'DELETE' });
  toast('Task deleted');
  await loadTasks();
}

// ─── Utils ────────────────────────────────────────────────────────────────────
function statusLabel(s) {
  return { pending: 'Pending', in_progress: 'In Progress', completed: 'Done' }[s] || s;
}
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

let toastTimer;
function toast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}