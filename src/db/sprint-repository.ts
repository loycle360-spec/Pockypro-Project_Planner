import { getDatabase } from '@/src/db/database';
import { id } from '@/src/lib/id';
import { isValidDateKey } from '@/src/lib/dates';
import type { Sprint, SprintDraft, SprintStatus, SprintTaskSummary, Task } from '@/src/types/project';

type SprintRow = { id: string; project_id: string; name: string; goal: string; start_date: string; end_date: string; status: SprintStatus; created_at: string; updated_at: string };
type TaskRow = { id: string; project_id: string; task_code: string; wbs_id: string; title: string; status: Task['status']; due_date: string | null; planned_start: string; planned_finish: string; duration_value: number; duration_unit: Task['durationUnit']; planned_hours: number; planned_cost: number; completed_at: string | null };
const mapSprint = (row: SprintRow): Sprint => ({ id: row.id, projectId: row.project_id, name: row.name, goal: row.goal, startDate: row.start_date, endDate: row.end_date, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at });
const mapTask = (row: TaskRow): Task => ({ id: row.id, projectId: row.project_id, taskCode: row.task_code, wbsId: row.wbs_id, title: row.title, status: row.status, dueDate: row.due_date, plannedStart: row.planned_start, plannedFinish: row.planned_finish, durationValue: Number(row.duration_value), durationUnit: row.duration_unit, plannedHours: Number(row.planned_hours), plannedCost: Number(row.planned_cost), completedAt: row.completed_at });

export const sprintRepository = {
  async list(projectId?: string): Promise<Sprint[]> {
    const db = await getDatabase();
    const rows = projectId
      ? await db.getAllAsync<SprintRow>('SELECT * FROM sprints WHERE project_id = ? ORDER BY start_date DESC, created_at DESC', [projectId])
      : await db.getAllAsync<SprintRow>('SELECT * FROM sprints ORDER BY start_date DESC, created_at DESC');
    return rows.map(mapSprint);
  },
  async get(sprintId: string): Promise<Sprint | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<SprintRow>('SELECT * FROM sprints WHERE id = ?', [sprintId]);
    return row ? mapSprint(row) : null;
  },
  async create(projectId: string, draft: SprintDraft): Promise<Sprint> {
    const name = draft.name.trim();
    if (!name) throw new Error('Enter a sprint name.');
    if (!isValidDateKey(draft.startDate) || !isValidDateKey(draft.endDate)) throw new Error('Enter valid sprint dates in YYYY-MM-DD format.');
    if (draft.startDate > draft.endDate) throw new Error('Sprint end date must be on or after its start date.');
    const db = await getDatabase();
    const now = new Date().toISOString();
    const sprint: Sprint = { id: id(), projectId, ...draft, name, goal: draft.goal.trim(), status: 'Planned', createdAt: now, updatedAt: now };
    await db.runAsync('INSERT INTO sprints(id, project_id, name, goal, start_date, end_date, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?)', [sprint.id, sprint.projectId, sprint.name, sprint.goal, sprint.startDate, sprint.endDate, sprint.status, now, now]);
    return sprint;
  },
  async setStatus(sprintId: string, status: SprintStatus): Promise<void> {
    const db = await getDatabase();
    await db.withExclusiveTransactionAsync(async (tx) => {
      if (status === 'Active' || status === 'Planned') {
        const conflict = await tx.getFirstAsync<{ conflicting_task: string }>(`SELECT own.task_id AS conflicting_task
          FROM sprint_tasks own
          JOIN sprints current ON current.id = own.sprint_id
          JOIN sprint_tasks other ON other.task_id = own.task_id AND other.sprint_id != own.sprint_id
          JOIN sprints open ON open.id = other.sprint_id
          WHERE own.sprint_id = ? AND current.status IN ('Completed', 'Cancelled')
            AND open.status IN ('Planned', 'Active') LIMIT 1`, [sprintId]);
        if (conflict) throw new Error('A task in this sprint already belongs to another open sprint.');
      }
      await tx.runAsync('UPDATE sprints SET status = ?, updated_at = ? WHERE id = ?', [status, new Date().toISOString(), sprintId]);
    });
  },
  async addTask(sprintId: string, taskId: string): Promise<void> {
    const db = await getDatabase();
    await db.withExclusiveTransactionAsync(async (tx) => {
      const sprint = await tx.getFirstAsync<{ project_id: string; status: SprintStatus }>('SELECT project_id, status FROM sprints WHERE id = ?', [sprintId]);
      const task = await tx.getFirstAsync<{ project_id: string }>('SELECT project_id FROM tasks WHERE id = ?', [taskId]);
      if (!sprint || !task) throw new Error('Sprint or task could not be found.');
      if (sprint.project_id !== task.project_id) throw new Error('A sprint can only contain tasks from its own project.');
      if (sprint.status === 'Completed' || sprint.status === 'Cancelled') throw new Error('This sprint is closed and cannot accept tasks.');
      const existing = await tx.getFirstAsync<{ sprint_id: string }>('SELECT st.sprint_id FROM sprint_tasks st JOIN sprints s ON s.id = st.sprint_id WHERE st.task_id = ? AND s.status NOT IN (?, ?) LIMIT 1', [taskId, 'Completed', 'Cancelled']);
      if (existing && existing.sprint_id !== sprintId) throw new Error('This task already belongs to another open sprint.');
      await tx.runAsync('INSERT OR IGNORE INTO sprint_tasks(sprint_id, task_id, added_at) VALUES(?,?,?)', [sprintId, taskId, new Date().toISOString()]);
    });
  },
  async removeTask(sprintId: string, taskId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM sprint_tasks WHERE sprint_id = ? AND task_id = ?', [sprintId, taskId]);
  },
  async listTasks(sprintId: string): Promise<Task[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<TaskRow>('SELECT tasks.* FROM tasks JOIN sprint_tasks ON sprint_tasks.task_id = tasks.id WHERE sprint_tasks.sprint_id = ? ORDER BY tasks.status = ?, (tasks.due_date IS NULL), tasks.due_date', [sprintId, 'Done']);
    return rows.map(mapTask);
  },
  async summary(sprintId: string): Promise<SprintTaskSummary> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ total: number; completed: number; planned_hours: number; completed_hours: number }>(`SELECT COUNT(*) AS total, SUM(CASE WHEN tasks.status = 'Done' THEN 1 ELSE 0 END) AS completed, COALESCE(SUM(tasks.planned_hours), 0) AS planned_hours, COALESCE(SUM(CASE WHEN tasks.status = 'Done' THEN tasks.planned_hours ELSE 0 END), 0) AS completed_hours FROM tasks JOIN sprint_tasks ON sprint_tasks.task_id = tasks.id WHERE sprint_tasks.sprint_id = ?`, [sprintId]);
    const total = Number(row?.total ?? 0);
    const completed = Number(row?.completed ?? 0);
    return { total, completed, remaining: total - completed, plannedHours: Number(row?.planned_hours ?? 0), completedHours: Number(row?.completed_hours ?? 0) };
  },
  async remove(sprintId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM sprints WHERE id = ?', [sprintId]);
  },
};
