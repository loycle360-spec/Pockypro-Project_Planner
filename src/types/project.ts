export type ProjectStatus = 'Not Started' | 'Planning' | 'In Progress' | 'On Hold' | 'At Risk' | 'Completed' | 'Cancelled';
export type ProjectPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ProjectHealth = 'Healthy' | 'At Risk' | 'Critical';
export type Methodology = 'Predictive' | 'Agile' | 'Hybrid' | 'Custom';

export interface Project {
  id: string; name: string; description: string; purpose: string; problem: string;
  objectives: string; successCriteria: string; sponsor: string; projectManager: string;
  startDate: string | null; targetDate: string | null; methodology: Methodology;
  status: ProjectStatus; priority: ProjectPriority; health: ProjectHealth;
  archived: boolean; createdAt: string; updatedAt: string;
}

export type ProjectDraft = Omit<Project, 'id' | 'createdAt' | 'updatedAt' | 'archived' | 'health'>;

export type TaskStatus = 'To Do' | 'In Progress' | 'Done';
export type DurationUnit = 'hours' | 'days' | 'weeks' | 'months';
export interface Task { id: string; projectId: string; taskCode: string; wbsId: string; title: string; status: TaskStatus; dueDate: string | null; plannedStart: string; plannedFinish: string; durationValue: number; durationUnit: DurationUnit; plannedHours: number; plannedCost: number; completedAt: string | null; }
export type TaskDraft = { title: string; dueDate: string | null; plannedStart?: string; plannedFinish?: string; durationValue?: number; durationUnit?: DurationUnit; plannedHours?: number; plannedCost?: number };
export interface TaskWithProject extends Task { projectName: string; }
export interface TaskResource { id: string; taskId: string; projectId: string; resourceName: string; manHours: number; cost: number; }

export type MilestoneStatus = 'Planned' | 'Achieved' | 'Missed';
export interface Milestone { id: string; projectId: string; name: string; targetDate: string | null; status: MilestoneStatus; }
export type MilestoneDraft = { name: string; targetDate: string | null };
export interface MilestoneWithProject extends Milestone { projectName: string; }

export type RiskStatus = 'Open' | 'Mitigated' | 'Closed';
export interface Risk { id: string; projectId: string; risk: string; probability: number; impact: number; status: RiskStatus; }
export type RiskDraft = { risk: string; probability: number; impact: number };

export type IssueStatus = 'Open' | 'Resolved';
export interface Issue { id: string; projectId: string; title: string; priority: ProjectPriority; status: IssueStatus; }
export type IssueDraft = { title: string; priority: ProjectPriority };

export interface Stakeholder { id: string; projectId: string; name: string; role: string; }
export type StakeholderDraft = { name: string; role: string };

export interface Note { id: string; projectId: string; body: string; createdAt: string; }
export type NoteDraft = { body: string };

export type SprintStatus = 'Planned' | 'Active' | 'Completed' | 'Cancelled';
export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: SprintStatus;
  createdAt: string;
  updatedAt: string;
}
export type SprintDraft = Pick<Sprint, 'name' | 'goal' | 'startDate' | 'endDate'>;
export interface SprintTaskSummary {
  total: number;
  completed: number;
  remaining: number;
  plannedHours: number;
  completedHours: number;
}
export interface ActivityEntry {
  id: string;
  projectId: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  occurredAt: string;
}


export interface ResourceProfile { resourceName: string; weeklyCapacityHours: number; workingDaysPerWeek: number; active: boolean; createdAt: string; updatedAt: string; }
export interface ResourceCapacitySummary { resourceName: string; weeklyCapacityHours: number; allocatedHours: number; utilisationPercent: number; overAllocated: boolean; taskCount: number; }
export interface SprintSnapshot { snapshotDate: string; totalTasks: number; completedTasks: number; plannedHours: number; completedHours: number; }
