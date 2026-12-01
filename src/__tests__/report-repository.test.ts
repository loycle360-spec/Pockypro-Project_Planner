/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite';
import { getDatabase } from '@/src/db/database';
import { projectRepository } from '@/src/db/project-repository';
import { reportRepository } from '@/src/db/report-repository';
import { taskRepository } from '@/src/db/task-repository';
import { migratedDatabase } from './sqlite-fixture';

jest.mock('@/src/db/database', () => ({ getDatabase: jest.fn() }));

it('combines same-day planned and completed effort without mixing projects', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    jest.mocked(getDatabase).mockResolvedValue(await migratedDatabase(sqlite));
    const draft = {
      name: 'Plan', description: '', purpose: '', problem: '', objectives: '',
      successCriteria: '', sponsor: '', projectManager: '', startDate: null, targetDate: null,
      status: 'Planning', priority: 'Medium', methodology: 'Hybrid',
    } as const;
    const project = await projectRepository.create(draft);
    const other = await projectRepository.create(draft);
    const first = await taskRepository.create(project.id, { title: 'First', dueDate: '2026-01-01', plannedHours: 2 });
    const second = await taskRepository.create(project.id, { title: 'Second', dueDate: '2026-01-02', plannedHours: 3 });
    await taskRepository.create(other.id, { title: 'Excluded', dueDate: '2026-01-01', plannedHours: 9 });
    const complete = sqlite.prepare("UPDATE tasks SET status = 'Done', completed_at = ? WHERE id = ?");
    complete.run('2026-01-02T09:00:00.000Z', first.id);
    complete.run('2026-01-02T16:00:00.000Z', second.id);

    await expect(reportRepository.projectSCurve(project.id)).resolves.toEqual([
      { date: '2026-01-01', planned: 2, actual: 0 },
      { date: '2026-01-02', planned: 5, actual: 5 },
    ]);
  } finally {
    sqlite.close();
  }
});
