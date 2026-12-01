import { getDatabase } from '@/src/db/database';
import { id } from '@/src/lib/id';
import { exportProjectXml } from '@/src/lib/project-xml';
import type { Schedule, ScheduleTask, ScheduleTaskDraft } from '@/src/types/schedule';

type ScheduleRow = { id: string; name: string; file_name: string; format: 'xml' | 'mpp'; created_at: string; updated_at: string };
type TaskRow = { id: string; schedule_id: string; task_code: string; wbs_id: string; name: string; start_date: string | null; finish_date: string | null; duration_days: number; progress: number; notes: string; outline_level: number; is_milestone: number };
const mapSchedule = (row: ScheduleRow): Schedule => ({ id: row.id, name: row.name, fileName: row.file_name, format: row.format, createdAt: row.created_at, updatedAt: row.updated_at });
const mapTask = (row: TaskRow): ScheduleTask => ({ id: row.id, scheduleId: row.schedule_id, taskCode: row.task_code, wbsId: row.wbs_id, name: row.name, startDate: row.start_date, finishDate: row.finish_date, durationDays: row.duration_days, progress: row.progress, notes: row.notes, outlineLevel: row.outline_level, isMilestone: Boolean(row.is_milestone) });

const insertTask = 'INSERT INTO schedule_tasks (id,schedule_id,task_code,wbs_id,name,start_date,finish_date,duration_days,progress,notes,outline_level,is_milestone) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)';
const buildTask = (scheduleId: string, draft: ScheduleTaskDraft, next: number): ScheduleTask => ({
  ...draft, id: id(), scheduleId, taskCode: `T-${String(next).padStart(3, '0')}`, wbsId: `${Math.max(1, draft.outlineLevel + 1)}.${next}`,
});
const taskValues = (task: ScheduleTask) => [task.id, task.scheduleId, task.taskCode, task.wbsId, task.name.trim(), task.startDate, task.finishDate, task.durationDays, task.progress, task.notes.trim(), task.outlineLevel, task.isMilestone ? 1 : 0];

export const scheduleRepository = {
  async list(): Promise<Schedule[]> { const db = await getDatabase(); const rows = await db.getAllAsync<ScheduleRow>('SELECT * FROM schedules ORDER BY updated_at DESC'); return rows.map(mapSchedule); },
  async get(scheduleId: string): Promise<Schedule | null> { const db = await getDatabase(); const row = await db.getFirstAsync<ScheduleRow>('SELECT * FROM schedules WHERE id = ?', [scheduleId]); return row ? mapSchedule(row) : null; },
  async listTasks(scheduleId: string): Promise<ScheduleTask[]> { const db = await getDatabase(); const rows = await db.getAllAsync<TaskRow>('SELECT * FROM schedule_tasks WHERE schedule_id = ? ORDER BY rowid', [scheduleId]); return rows.map(mapTask); },
  async createFromTasks(name: string, fileName: string, format: 'xml' | 'mpp', drafts: ScheduleTaskDraft[]): Promise<Schedule> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const schedule: Schedule = { id: id(), name: name.trim() || 'Imported schedule', fileName, format, createdAt: now, updatedAt: now };
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.runAsync('INSERT INTO schedules (id,name,file_name,format,created_at,updated_at) VALUES (?,?,?,?,?,?)', [schedule.id, schedule.name, schedule.fileName, schedule.format, now, now]);
      const statement = await transaction.prepareAsync(insertTask);
      try {
        for (const [index, draft] of drafts.entries()) {
          await statement.executeAsync(taskValues(buildTask(schedule.id, draft, index + 1)));
        }
      } finally {
        await statement.finalizeAsync();
      }
    });
    return schedule;
  },
  async addTask(scheduleId: string, draft: ScheduleTaskDraft, number?: number, skipTouch = false): Promise<ScheduleTask> {
    const db = await getDatabase();
    const current = number === undefined
      ? await db.getFirstAsync<{ last_number: number | null }>("SELECT MAX(CAST(SUBSTR(task_code, 3) AS INTEGER)) AS last_number FROM schedule_tasks WHERE schedule_id = ?", [scheduleId])
      : undefined;
    const task = buildTask(scheduleId, draft, number ?? ((current?.last_number ?? 0) + 1));
    await db.runAsync(insertTask, taskValues(task));
    if (!skipTouch) await db.runAsync('UPDATE schedules SET updated_at = ? WHERE id = ?', [new Date().toISOString(), scheduleId]);
    return task;
  },
  async updateTask(taskId: string, patch: Partial<Pick<ScheduleTask, 'name' | 'startDate' | 'finishDate' | 'durationDays' | 'progress' | 'notes'>>): Promise<void> {
    const db = await getDatabase();
    const task = await db.getFirstAsync<{ schedule_id: string }>('SELECT schedule_id FROM schedule_tasks WHERE id = ?', [taskId]);
    if (!task) return;
    const fields: string[] = []; const values: (string | number | null)[] = [];
    const map: Record<string, string> = { name: 'name', startDate: 'start_date', finishDate: 'finish_date', durationDays: 'duration_days', progress: 'progress', notes: 'notes' };
    for (const [key, value] of Object.entries(patch)) { if (map[key]) { fields.push(`${map[key]} = ?`); values.push(value === undefined ? null : value as string | number | null); } }
    if (!fields.length) return;
    values.push(taskId); await db.runAsync(`UPDATE schedule_tasks SET ${fields.join(', ')} WHERE id = ?`, values);
    await db.runAsync('UPDATE schedules SET updated_at = ? WHERE id = ?', [new Date().toISOString(), task.schedule_id]);
  },
  async remove(scheduleId: string): Promise<void> { const db = await getDatabase(); await db.runAsync('DELETE FROM schedules WHERE id = ?', [scheduleId]); },
  async exportXml(scheduleId: string): Promise<string> { const schedule = await this.get(scheduleId); const tasks = await this.listTasks(scheduleId); if (!schedule) throw new Error('Schedule not found.'); return exportProjectXml(schedule.name, tasks); },
};
