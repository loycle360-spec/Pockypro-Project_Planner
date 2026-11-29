import { create } from 'zustand';
import { projectRepository } from '@/src/db/project-repository';
import { taskRepository } from '@/src/db/task-repository';
import { milestoneRepository } from '@/src/db/milestone-repository';
import { riskRepository } from '@/src/db/risk-repository';
import { issueRepository } from '@/src/db/issue-repository';
import { stakeholderRepository } from '@/src/db/stakeholder-repository';
import { noteRepository } from '@/src/db/note-repository';
import type { Issue, IssueDraft, IssueStatus, Milestone, MilestoneDraft, MilestoneStatus, Note, NoteDraft, Project, Risk, RiskDraft, RiskStatus, Stakeholder, StakeholderDraft, Task, TaskDraft, TaskStatus } from '@/src/types/project';

type State = {
  project: Project | null; tasks: Task[]; milestones: Milestone[]; risks: Risk[]; issues: Issue[]; stakeholders: Stakeholder[]; notes: Note[];
  loading: boolean; error: string | null;
  load: (projectId: string) => Promise<void>;
  addTask: (draft: TaskDraft) => Promise<Task | null>;
  setTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>;
  removeTask: (taskId: string) => Promise<void>;
  addMilestone: (draft: MilestoneDraft) => Promise<void>;
  setMilestoneStatus: (milestoneId: string, status: MilestoneStatus) => Promise<void>;
  removeMilestone: (milestoneId: string) => Promise<void>;
  addRisk: (draft: RiskDraft) => Promise<void>;
  setRiskStatus: (riskId: string, status: RiskStatus) => Promise<void>;
  removeRisk: (riskId: string) => Promise<void>;
  addIssue: (draft: IssueDraft) => Promise<void>;
  setIssueStatus: (issueId: string, status: IssueStatus) => Promise<void>;
  removeIssue: (issueId: string) => Promise<void>;
  addStakeholder: (draft: StakeholderDraft) => Promise<void>;
  removeStakeholder: (stakeholderId: string) => Promise<void>;
  addNote: (draft: NoteDraft) => Promise<void>;
  removeNote: (noteId: string) => Promise<void>;
};

export const useProjectDetailStore = create<State>((set, get) => {
  const refresh = async (projectId: string) => {
    await projectRepository.recalculateHealth(projectId);
    const [project, tasks, milestones, risks, issues, stakeholders, notes] = await Promise.all([
      projectRepository.get(projectId),
      taskRepository.list(projectId),
      milestoneRepository.list(projectId),
      riskRepository.list(projectId),
      issueRepository.list(projectId),
      stakeholderRepository.list(projectId),
      noteRepository.list(projectId),
    ]);
    set({ project, tasks, milestones, risks, issues, stakeholders, notes });
  };

  const runMutation = async <T,>(mutate: () => Promise<T>, failureMessage: string): Promise<T | null> => {
    const projectId = get().project?.id;
    if (!projectId) return null;
    try { const result = await mutate(); await refresh(projectId); return result; }
    catch { set({ error: failureMessage }); return null; }
  };

  return {
    project: null, tasks: [], milestones: [], risks: [], issues: [], stakeholders: [], notes: [], loading: false, error: null,

    load: async (projectId) => { set({ loading: true, error: null }); try { await refresh(projectId); } catch { set({ error: 'Unable to load this project. Your data remains safely stored on this device.' }); } finally { set({ loading: false }); } },

    addTask: (draft) => runMutation(() => taskRepository.create(get().project!.id, draft), 'Unable to save this task.'),
    setTaskStatus: async (taskId, status) => { await runMutation(() => taskRepository.setStatus(taskId, status), 'Unable to update this task.'); },
    removeTask: async (taskId) => { await runMutation(() => taskRepository.remove(taskId), 'Unable to remove this task.'); },

    addMilestone: async (draft) => { await runMutation(() => milestoneRepository.create(get().project!.id, draft), 'Unable to save this milestone.'); },
    setMilestoneStatus: async (milestoneId, status) => { await runMutation(() => milestoneRepository.setStatus(milestoneId, status), 'Unable to update this milestone.'); },
    removeMilestone: async (milestoneId) => { await runMutation(() => milestoneRepository.remove(milestoneId), 'Unable to remove this milestone.'); },

    addRisk: async (draft) => { await runMutation(() => riskRepository.create(get().project!.id, draft), 'Unable to save this risk.'); },
    setRiskStatus: async (riskId, status) => { await runMutation(() => riskRepository.setStatus(riskId, status), 'Unable to update this risk.'); },
    removeRisk: async (riskId) => { await runMutation(() => riskRepository.remove(riskId), 'Unable to remove this risk.'); },

    addIssue: async (draft) => { await runMutation(() => issueRepository.create(get().project!.id, draft), 'Unable to save this issue.'); },
    setIssueStatus: async (issueId, status) => { await runMutation(() => issueRepository.setStatus(issueId, status), 'Unable to update this issue.'); },
    removeIssue: async (issueId) => { await runMutation(() => issueRepository.remove(issueId), 'Unable to remove this issue.'); },

    addStakeholder: async (draft) => { await runMutation(() => stakeholderRepository.create(get().project!.id, draft), 'Unable to save this stakeholder.'); },
    removeStakeholder: async (stakeholderId) => { await runMutation(() => stakeholderRepository.remove(stakeholderId), 'Unable to remove this stakeholder.'); },
    addNote: async (draft) => { await runMutation(() => noteRepository.create(get().project!.id, draft), 'Unable to save this note.'); },
    removeNote: async (noteId) => { await runMutation(() => noteRepository.remove(noteId), 'Unable to remove this note.'); },
  };
});
