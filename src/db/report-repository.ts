import { getDatabase } from '@/src/db/database';
import { todayKey } from '@/src/lib/dates';

export interface SCurvePoint { date: string; planned: number; actual: number; }

export const reportRepository = {
  async projectSCurve(projectId: string): Promise<SCurvePoint[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SCurvePoint>(`
      WITH effort AS (
        SELECT planned_finish AS date, planned_hours AS planned, 0 AS actual
        FROM tasks WHERE project_id = ? AND planned_finish != ''
        UNION ALL
        SELECT substr(completed_at, 1, 10) AS date, 0 AS planned, planned_hours AS actual
        FROM tasks WHERE project_id = ? AND completed_at IS NOT NULL
      ), daily AS (
        SELECT date, SUM(planned) AS planned, SUM(actual) AS actual
        FROM effort GROUP BY date
      )
      SELECT date,
        SUM(planned) OVER days AS planned,
        SUM(actual) OVER days AS actual
      FROM daily
      WINDOW days AS (ORDER BY date ROWS UNBOUNDED PRECEDING)
      ORDER BY date`, [projectId, projectId]);
    if (rows.length) return rows.map((row) => ({ date: row.date, planned: Number(row.planned), actual: Number(row.actual) }));
    return [{ date: todayKey(), planned: 0, actual: 0 }];
  },
};
