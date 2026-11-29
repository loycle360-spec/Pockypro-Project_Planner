import { getDatabase } from '@/src/db/database';
import { todayKey } from '@/src/lib/dates';

export interface DashboardMetrics {
  activeProjects: number;
  completedProjects: number;
  openTasks: number;
  overdueTasks: number;
  upcomingMilestones: number;
  criticalRisks: number;
}
export interface ProjectResourceSummary { plannedHours: number; plannedCost: number; allocatedHours: number; allocatedCost: number; }

export const dashboardRepository = {
  async metrics(): Promise<DashboardMetrics> {
    const db = await getDatabase();
    const today = todayKey();
    const row = await db.getFirstAsync<DashboardMetrics>(
      `SELECT
        (SELECT COUNT(*) FROM projects WHERE archived = 0 AND status NOT IN (?, ?)) AS activeProjects,
        (SELECT COUNT(*) FROM projects WHERE archived = 0 AND status = ?) AS completedProjects,
        (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status != ?) AS openTasks,
        (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status != ? AND tasks.due_date IS NOT NULL AND tasks.due_date < ?) AS overdueTasks,
        (SELECT COUNT(*) FROM milestones JOIN projects ON projects.id = milestones.project_id WHERE projects.archived = 0 AND milestones.status = ? AND milestones.target_date IS NOT NULL AND milestones.target_date >= ?) AS upcomingMilestones,
        (SELECT COUNT(*) FROM risks JOIN projects ON projects.id = risks.project_id WHERE projects.archived = 0 AND risks.status = ? AND risks.probability >= ? AND risks.impact >= ?) AS criticalRisks`,
      ['Completed', 'Cancelled', 'Completed', 'Done', 'Done', today, 'Planned', today, 'Open', 4, 4],
    );
    return {
      activeProjects: Number(row?.activeProjects ?? 0),
      completedProjects: Number(row?.completedProjects ?? 0),
      openTasks: Number(row?.openTasks ?? 0),
      overdueTasks: Number(row?.overdueTasks ?? 0),
      upcomingMilestones: Number(row?.upcomingMilestones ?? 0),
      criticalRisks: Number(row?.criticalRisks ?? 0),
    };
  },
  async projectResourceSummary(projectId: string): Promise<ProjectResourceSummary> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<ProjectResourceSummary>('SELECT COALESCE(SUM(planned_hours), 0) AS plannedHours, COALESCE(SUM(planned_cost), 0) AS plannedCost, COALESCE((SELECT SUM(man_hours) FROM task_resources WHERE project_id = ?), 0) AS allocatedHours, COALESCE((SELECT SUM(cost) FROM task_resources WHERE project_id = ?), 0) AS allocatedCost FROM tasks WHERE project_id = ?', [projectId, projectId, projectId]);
    return { plannedHours: Number(row?.plannedHours ?? 0), plannedCost: Number(row?.plannedCost ?? 0), allocatedHours: Number(row?.allocatedHours ?? 0), allocatedCost: Number(row?.allocatedCost ?? 0) };
  },
};
