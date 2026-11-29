import { getDatabase } from '@/src/db/database';
import { todayKey } from '@/src/lib/dates';

export interface SCurvePoint { date: string; planned: number; actual: number; }

export const reportRepository = {
  async projectSCurve(projectId: string): Promise<SCurvePoint[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ date: string; planned: number; actual: number }>(`WITH dates AS (SELECT planned_finish AS date FROM tasks WHERE project_id = ? AND planned_finish != '' UNION SELECT completed_at AS date FROM tasks WHERE project_id = ? AND completed_at IS NOT NULL) SELECT date, (SELECT COALESCE(SUM(planned_hours), 0) FROM tasks t WHERE t.project_id = ? AND t.planned_finish != '' AND t.planned_finish <= dates.date) AS planned, (SELECT COALESCE(SUM(planned_hours), 0) FROM tasks t WHERE t.project_id = ? AND t.completed_at IS NOT NULL AND substr(t.completed_at, 1, 10) <= dates.date) AS actual FROM dates WHERE date IS NOT NULL ORDER BY date`, [projectId, projectId, projectId, projectId]);
    if (rows.length) return rows.map((row) => ({ date: row.date, planned: Number(row.planned), actual: Number(row.actual) }));
    return [{ date: todayKey(), planned: 0, actual: 0 }];
  },
};
