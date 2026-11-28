export type ScheduleFormat = 'xml' | 'mpp';

export interface Schedule {
  id: string;
  name: string;
  fileName: string;
  format: ScheduleFormat;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleTask {
  id: string;
  scheduleId: string;
  taskCode: string;
  wbsId: string;
  name: string;
  startDate: string | null;
  finishDate: string | null;
  durationDays: number;
  progress: number;
  notes: string;
  outlineLevel: number;
  isMilestone: boolean;
}

export interface ScheduleTaskDraft {
  name: string;
  startDate: string | null;
  finishDate: string | null;
  durationDays: number;
  progress: number;
  notes: string;
  outlineLevel: number;
  isMilestone: boolean;
}
