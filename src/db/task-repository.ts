import { getDatabase } from '@/src/db/database';
import { id } from '@/src/lib/id';
import type { Task, TaskDraft, TaskResource, TaskStatus, TaskWithProject } from '@/src/types/project';

type Row = { id: string; project_id: string; task_code: string; wbs_id: string; title: string; status: TaskStatus; due_date: string | null; planned_start: string; planned_finish: string; duration_value: number; duration_unit: Task['durationUnit']; planned_hours: number; planned_cost: number; completed_at: string | null };
const mapRow = (row: Row): Task => ({ id: row.id, projectId: row.project_id, taskCode: row.task_code, wbsId: row.wbs_id, title: row.title, status: row.status, dueDate: row.due_date, plannedStart: row.planned_start, plannedFinish: row.planned_finish, durationValue: Number(row.duration_value), durationUnit: row.duration_unit, plannedHours: Number(row.planned_hours), plannedCost: Number(row.planned_cost), completedAt: row.completed_at });

export const taskRepository = {
  async list(projectId: string): Promise<Task[]> { const db = await getDatabase(); const rows = await db.getAllAsync<Row>('SELECT * FROM tasks WHERE project_id = ? ORDER BY (due_date IS NULL), due_date ASC', [projectId]); return rows.map(mapRow); },

  async listOpenWithProject(): Promise<TaskWithProject[]> { const db = await getDatabase(); const rows = await db.getAllAsync<Row & { project_name: string }>('SELECT tasks.*, projects.name AS project_name FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE tasks.status != ? AND projects.archived = 0 ORDER BY (tasks.due_date IS NULL), tasks.due_date ASC', ['Done']); return rows.map((row) => ({ ...mapRow(row), projectName: row.project_name })); },

  async listAllWithProject(): Promise<TaskWithProject[]> { const db = await getDatabase(); const rows = await db.getAllAsync<Row & { project_name: string }>('SELECT tasks.*, projects.name AS project_name FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 ORDER BY tasks.status = ?, (tasks.due_date IS NULL), tasks.due_date ASC', ['Done']); return rows.map((row) => ({ ...mapRow(row), projectName: row.project_name })); },

  async create(projectId: string, draft: TaskDraft): Promise<Task> {
    const db = await getDatabase();
    let task: Task | undefined;
    await db.withExclusiveTransactionAsync(async (transaction) => {
      const project = await transaction.getFirstAsync<{ id: string }>(
        'SELECT id FROM projects WHERE id = ?',
        [projectId],
      );
      if (!project) throw new Error('Project not found.');

      const sequence = await transaction.getFirstAsync<{ last_number: number }>(
        `INSERT INTO task_sequences (project_id, last_number) VALUES (?, 1)
         ON CONFLICT(project_id) DO UPDATE SET last_number = last_number + 1
         RETURNING last_number`,
        [projectId],
      );
      if (!sequence) throw new Error('Unable to allocate a task number.');
      const nextNumber = sequence.last_number;
      const newTask: Task = { id: id(), projectId, taskCode: `T-${String(nextNumber).padStart(3, '0')}`, wbsId: `1.${nextNumber}`, title: draft.title.trim(), status: 'To Do', dueDate: draft.dueDate, plannedStart: draft.plannedStart ?? draft.dueDate ?? '', plannedFinish: draft.plannedFinish ?? draft.dueDate ?? '', durationValue: draft.durationValue ?? 1, durationUnit: draft.durationUnit ?? 'days', plannedHours: draft.plannedHours ?? 0, plannedCost: draft.plannedCost ?? 0, completedAt: null };
      task = newTask;
      await transaction.runAsync('INSERT INTO tasks (id, project_id, task_code, wbs_id, title, status, due_date, planned_start, planned_finish, duration_value, duration_unit, planned_hours, planned_cost, completed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)', [newTask.id, newTask.projectId, newTask.taskCode, newTask.wbsId, newTask.title, newTask.status, newTask.dueDate, newTask.plannedStart, newTask.plannedFinish, newTask.durationValue, newTask.durationUnit, newTask.plannedHours, newTask.plannedCost, newTask.completedAt]);
    });
    if (!task) throw new Error('Unable to create task.');
    return task;
  },

  async listResources(taskId: string): Promise<TaskResource[]> { const db = await getDatabase(); const rows = await db.getAllAsync<{ id: string; task_id: string; project_id: string; resource_name: string; man_hours: number; cost: number }>('SELECT * FROM task_resources WHERE task_id = ? ORDER BY resource_name', [taskId]); return rows.map((row) => ({ id: row.id, taskId: row.task_id, projectId: row.project_id, resourceName: row.resource_name, manHours: Number(row.man_hours), cost: Number(row.cost) })); },

  async addResource(taskId: string, projectId: string, resourceName: string, manHours: number, cost: number): Promise<void> { const db = await getDatabase(); await db.runAsync('INSERT INTO task_resources (id, task_id, project_id, resource_name, man_hours, cost) VALUES (?,?,?,?,?,?)', [id(), taskId, projectId, resourceName.trim(), manHours, cost]); },

  async setStatus(taskId: string, status: TaskStatus): Promise<void> { const db = await getDatabase(); const completedAt = status === 'Done' ? new Date().toISOString() : null; await db.runAsync('UPDATE tasks SET status = ?, completed_at = ? WHERE id = ?', [status, completedAt, taskId]); },

  async remove(taskId: string): Promise<void> { const db = await getDatabase(); await db.runAsync('DELETE FROM tasks WHERE id = ?', [taskId]); },

};
