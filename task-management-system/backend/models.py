import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'database', 'tasks.db')


def get_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_conn()
    conn.execute('''
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            deadline TEXT,
            priority TEXT DEFAULT 'medium',
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()


class Task:
    def __init__(self, id, title, description, deadline, priority, status, created_at, updated_at):
        self.id = id
        self.title = title
        self.description = description
        self.deadline = deadline
        self.priority = priority
        self.status = status
        self.created_at = created_at
        self.updated_at = updated_at

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'deadline': self.deadline,
            'priority': self.priority,
            'status': self.status,
            'created_at': self.created_at,
            'updated_at': self.updated_at
        }

    @staticmethod
    def _row_to_task(row):
        if row is None:
            return None
        return Task(row['id'], row['title'], row['description'], row['deadline'],
                    row['priority'], row['status'], row['created_at'], row['updated_at'])

    @staticmethod
    def get_all(status_filter=None, priority_filter=None):
        conn = get_conn()
        query = 'SELECT * FROM tasks'
        params = []
        conditions = []
        if status_filter:
            conditions.append('status = ?')
            params.append(status_filter)
        if priority_filter:
            conditions.append('priority = ?')
            params.append(priority_filter)
        if conditions:
            query += ' WHERE ' + ' AND '.join(conditions)
        query += ' ORDER BY created_at DESC'
        rows = conn.execute(query, params).fetchall()
        conn.close()
        return [Task._row_to_task(r) for r in rows]

    @staticmethod
    def get_by_id(task_id):
        conn = get_conn()
        row = conn.execute('SELECT * FROM tasks WHERE id = ?', (task_id,)).fetchone()
        conn.close()
        return Task._row_to_task(row)

    @staticmethod
    def create(title, description='', deadline=None, priority='medium'):
        conn = get_conn()
        cursor = conn.execute(
            'INSERT INTO tasks (title, description, deadline, priority, status) VALUES (?, ?, ?, ?, ?)',
            (title, description, deadline, priority, 'pending')
        )
        conn.commit()
        task_id = cursor.lastrowid
        conn.close()
        return Task.get_by_id(task_id)

    @staticmethod
    def update(task_id, **kwargs):
        allowed = {'title', 'description', 'deadline', 'priority', 'status'}
        updates = {k: v for k, v in kwargs.items() if k in allowed}
        if not updates:
            return Task.get_by_id(task_id)
        set_clause = ', '.join([f'{k} = ?' for k in updates])
        set_clause += ', updated_at = CURRENT_TIMESTAMP'
        values = list(updates.values()) + [task_id]
        conn = get_conn()
        conn.execute(f'UPDATE tasks SET {set_clause} WHERE id = ?', values)
        conn.commit()
        conn.close()
        return Task.get_by_id(task_id)

    @staticmethod
    def delete(task_id):
        conn = get_conn()
        conn.execute('DELETE FROM tasks WHERE id = ?', (task_id,))
        conn.commit()
        conn.close()
        return True

    @staticmethod
    def get_stats():
        conn = get_conn()
        total = conn.execute('SELECT COUNT(*) FROM tasks').fetchone()[0]
        pending = conn.execute("SELECT COUNT(*) FROM tasks WHERE status='pending'").fetchone()[0]
        in_progress = conn.execute("SELECT COUNT(*) FROM tasks WHERE status='in_progress'").fetchone()[0]
        completed = conn.execute("SELECT COUNT(*) FROM tasks WHERE status='completed'").fetchone()[0]
        conn.close()
        return {'total': total, 'pending': pending, 'in_progress': in_progress, 'completed': completed}