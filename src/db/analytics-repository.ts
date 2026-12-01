import { getDatabase } from '@/src/db/database';

export interface AnalyticsOverview {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalTasks: number;
  openTasks: number;
  completedTasks: number;
  overdueTasks: number;
  upcomingMilestones: number;
  plannedHours: number;
  allocatedHours: number;
  allocatedCost: number;
}
export interface ProjectStatusCount { status: string; count: number; }
export interface ResourceAllocation { resourceName: string; allocatedHours: number; allocatedCost: number; taskCount: number; }
export interface DeliveryTrend { completedLast14Days: number; remainingTasks: number; estimatedDaysRemaining: number | null; }

export const analyticsRepository = {
  async overview(): Promise<AnalyticsOverview> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<AnalyticsOverview>(`SELECT
      (SELECT COUNT(*) FROM projects WHERE archived = 0) AS totalProjects,
      (SELECT COUNT(*) FROM projects WHERE archived = 0 AND status NOT IN ('Completed', 'Cancelled')) AS activeProjects,
      (SELECT COUNT(*) FROM projects WHERE archived = 0 AND status = 'Completed') AS completedProjects,
      (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0) AS totalTasks,
      (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status != 'Done') AS openTasks,
      (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status = 'Done') AS completedTasks,
      (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status != 'Done' AND tasks.due_date IS NOT NULL AND tasks.due_date < date('now','localtime')) AS overdueTasks,
      (SELECT COUNT(*) FROM milestones JOIN projects ON projects.id = milestones.project_id WHERE projects.archived = 0 AND milestones.status = 'Planned' AND milestones.target_date >= date('now','localtime')) AS upcomingMilestones,
      (SELECT COALESCE(SUM(tasks.planned_hours),0) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0) AS plannedHours,
      (SELECT COALESCE(SUM(task_resources.man_hours),0) FROM task_resources JOIN projects ON projects.id = task_resources.project_id WHERE projects.archived = 0) AS allocatedHours,
      (SELECT COALESCE(SUM(task_resources.cost),0) FROM task_resources JOIN projects ON projects.id = task_resources.project_id WHERE projects.archived = 0) AS allocatedCost`);
    return {
      totalProjects: Number(row?.totalProjects ?? 0), activeProjects: Number(row?.activeProjects ?? 0), completedProjects: Number(row?.completedProjects ?? 0),
      totalTasks: Number(row?.totalTasks ?? 0), openTasks: Number(row?.openTasks ?? 0), completedTasks: Number(row?.completedTasks ?? 0), overdueTasks: Number(row?.overdueTasks ?? 0),
      upcomingMilestones: Number(row?.upcomingMilestones ?? 0), plannedHours: Number(row?.plannedHours ?? 0), allocatedHours: Number(row?.allocatedHours ?? 0), allocatedCost: Number(row?.allocatedCost ?? 0),
    };
  },
  async deliveryTrend(): Promise<DeliveryTrend> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ completed_last_14_days: number; remaining_tasks: number }>(`SELECT
      (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status = 'Done' AND datetime(tasks.completed_at) >= datetime('now','-14 days')) AS completed_last_14_days,
      (SELECT COUNT(*) FROM tasks JOIN projects ON projects.id = tasks.project_id WHERE projects.archived = 0 AND tasks.status != 'Done') AS remaining_tasks`);
    const completedLast14Days = Number(row?.completed_last_14_days ?? 0);
    const remainingTasks = Number(row?.remaining_tasks ?? 0);
    const dailyRate = completedLast14Days / 14;
    return { completedLast14Days, remainingTasks, estimatedDaysRemaining: dailyRate > 0 ? Math.ceil(remainingTasks / dailyRate) : null };
  },
  async projectStatuses(): Promise<ProjectStatusCount[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProjectStatusCount>('SELECT status, COUNT(*) AS count FROM projects WHERE archived = 0 GROUP BY status ORDER BY count DESC, status ASC');
    return rows.map((row) => ({ status: row.status, count: Number(row.count) }));
  },
  async resourceAllocations(): Promise<ResourceAllocation[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ resource_name: string; allocated_hours: number; allocated_cost: number; task_count: number }>(`SELECT tr.resource_name, SUM(tr.man_hours) AS allocated_hours, SUM(tr.cost) AS allocated_cost, COUNT(DISTINCT tr.task_id) AS task_count
      FROM task_resources tr JOIN projects p ON p.id = tr.project_id WHERE p.archived = 0
      GROUP BY tr.resource_name ORDER BY allocated_hours DESC, tr.resource_name ASC`);
    return rows.map((row) => ({ resourceName: row.resource_name, allocatedHours: Number(row.allocated_hours), allocatedCost: Number(row.allocated_cost), taskCount: Number(row.task_count) }));
  },
};
