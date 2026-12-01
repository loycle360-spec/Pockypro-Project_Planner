import { getDatabase } from '@/src/db/database';
import { id } from '@/src/lib/id';
import { todayKey } from '@/src/lib/dates';
import type { ResourceCapacitySummary, ResourceProfile, SprintSnapshot } from '@/src/types/project';

type ProfileRow = { resource_name: string; weekly_capacity_hours: number; working_days_per_week: number; active: number; created_at: string; updated_at: string };
const mapProfile = (row: ProfileRow): ResourceProfile => ({ resourceName: row.resource_name, weeklyCapacityHours: Number(row.weekly_capacity_hours), workingDaysPerWeek: Number(row.working_days_per_week), active: row.active === 1, createdAt: row.created_at, updatedAt: row.updated_at });

export const planningRepository = {
  async resources(): Promise<ResourceProfile[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProfileRow>('SELECT * FROM resource_profiles ORDER BY active DESC, resource_name COLLATE NOCASE');
    return rows.map(mapProfile);
  },
  async saveResource(resourceName: string, weeklyCapacityHours: number, workingDaysPerWeek: number): Promise<void> {
    const name = resourceName.trim();
    if (!name) throw new Error('Enter a resource name.');
    if (!Number.isFinite(weeklyCapacityHours) || weeklyCapacityHours < 0 || weeklyCapacityHours > 168) throw new Error('Weekly capacity must be between 0 and 168 hours.');
    if (!Number.isInteger(workingDaysPerWeek) || workingDaysPerWeek < 1 || workingDaysPerWeek > 7) throw new Error('Working days must be between 1 and 7.');
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(`INSERT INTO resource_profiles(resource_name, weekly_capacity_hours, working_days_per_week, active, created_at, updated_at)
      VALUES(?,?,?,?,?,?) ON CONFLICT(resource_name) DO UPDATE SET weekly_capacity_hours=excluded.weekly_capacity_hours, working_days_per_week=excluded.working_days_per_week, active=1, updated_at=excluded.updated_at`,
      [name, weeklyCapacityHours, workingDaysPerWeek, 1, now, now]);
  },
  async setResourceActive(resourceName: string, active: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE resource_profiles SET active = ?, updated_at = ? WHERE resource_name = ?', [active ? 1 : 0, new Date().toISOString(), resourceName]);
  },
  async capacitySummary(): Promise<ResourceCapacitySummary[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProfileRow & { allocated_hours: number; task_count: number }>(`SELECT rp.*,
      COALESCE(SUM(CASE WHEN t.id IS NOT NULL AND t.status != 'Done' THEN tr.man_hours ELSE 0 END),0) AS allocated_hours,
      COUNT(DISTINCT CASE WHEN t.id IS NOT NULL AND t.status != 'Done' THEN t.id END) AS task_count
      FROM resource_profiles rp
      LEFT JOIN task_resources tr ON tr.resource_name = rp.resource_name
      LEFT JOIN tasks t ON t.id = tr.task_id AND t.planned_start <= date('now','+6 days') AND COALESCE(NULLIF(t.planned_finish,''), t.planned_start) >= date('now')
      LEFT JOIN projects p ON p.id = t.project_id
      WHERE rp.active = 1 AND (p.id IS NULL OR p.archived = 0) GROUP BY rp.resource_name ORDER BY rp.resource_name COLLATE NOCASE`);
    return rows.map((row) => {
      const profile = mapProfile(row);
      const allocatedHours = Number(row.allocated_hours);
      const utilisationPercent = profile.weeklyCapacityHours > 0 ? allocatedHours / profile.weeklyCapacityHours * 100 : allocatedHours > 0 ? 100 : 0;
      return { resourceName: profile.resourceName, weeklyCapacityHours: profile.weeklyCapacityHours, allocatedHours, utilisationPercent, overAllocated: allocatedHours > profile.weeklyCapacityHours, taskCount: Number(row.task_count) };
    });
  },
  async recordSprintSnapshot(sprintId: string, snapshotDate = todayKey()): Promise<void> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ total: number; completed: number; planned_hours: number; completed_hours: number }>(`SELECT COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN t.status='Done' THEN 1 ELSE 0 END),0) AS completed,
      COALESCE(SUM(t.planned_hours),0) AS planned_hours,
      COALESCE(SUM(CASE WHEN t.status='Done' THEN t.planned_hours ELSE 0 END),0) AS completed_hours
      FROM sprint_tasks st JOIN tasks t ON t.id=st.task_id WHERE st.sprint_id=?`, [sprintId]);
    await db.runAsync(`INSERT INTO sprint_snapshots(id,sprint_id,snapshot_date,total_tasks,completed_tasks,planned_hours,completed_hours)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(sprint_id,snapshot_date) DO UPDATE SET total_tasks=excluded.total_tasks, completed_tasks=excluded.completed_tasks, planned_hours=excluded.planned_hours, completed_hours=excluded.completed_hours`,
      [id(), sprintId, snapshotDate, Number(row?.total ?? 0), Number(row?.completed ?? 0), Number(row?.planned_hours ?? 0), Number(row?.completed_hours ?? 0)]);
  },
  async sprintHistory(sprintId: string): Promise<SprintSnapshot[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ snapshot_date: string; total_tasks: number; completed_tasks: number; planned_hours: number; completed_hours: number }>('SELECT * FROM sprint_snapshots WHERE sprint_id=? ORDER BY snapshot_date', [sprintId]);
    return rows.map((row) => ({ snapshotDate: row.snapshot_date, totalTasks: Number(row.total_tasks), completedTasks: Number(row.completed_tasks), plannedHours: Number(row.planned_hours), completedHours: Number(row.completed_hours) }));
  },
};
