from flask import Blueprint, jsonify, request
from models import Task

tasks_bp = Blueprint('tasks', __name__)


@tasks_bp.route('/tasks', methods=['GET'])
def get_tasks():
    status_filter = request.args.get('status')
    priority_filter = request.args.get('priority')
    tasks = Task.get_all(status_filter, priority_filter)
    return jsonify([t.to_dict() for t in tasks])


@tasks_bp.route('/tasks/<int:task_id>', methods=['GET'])
def get_task(task_id):
    task = Task.get_by_id(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    return jsonify(task.to_dict())


@tasks_bp.route('/tasks', methods=['POST'])
def create_task():
    data = request.get_json()
    if not data or not data.get('title'):
        return jsonify({'error': 'Title is required'}), 400
    task = Task.create(
        title=data['title'],
        description=data.get('description', ''),
        deadline=data.get('deadline'),
        priority=data.get('priority', 'medium')
    )
    return jsonify(task.to_dict()), 201


@tasks_bp.route('/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    task = Task.get_by_id(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    updated = Task.update(task_id, **data)
    return jsonify(updated.to_dict())


@tasks_bp.route('/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    task = Task.get_by_id(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    Task.delete(task_id)
    return jsonify({'message': 'Task deleted successfully'})


@tasks_bp.route('/stats', methods=['GET'])
def get_stats():
    return jsonify(Task.get_stats())