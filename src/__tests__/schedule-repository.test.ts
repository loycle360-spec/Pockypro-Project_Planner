/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite';
import { getDatabase } from '@/src/db/database';
import { migratedDatabase } from './sqlite-fixture';
import { scheduleRepository } from '@/src/db/schedule-repository';
import type { ScheduleTaskDraft } from '@/src/types/schedule';

jest.mock('@/src/db/database', () => ({ getDatabase: jest.fn() }));

describe('schedule imports', () => {
  const draft: ScheduleTaskDraft = {
    name: 'Review draft', startDate: null, finishDate: null, durationDays: 1,
    progress: 0, notes: '', outlineLevel: 1, isMilestone: false,
  };
  let sqlite: DatabaseSync;

  beforeEach(async () => {
    sqlite = new DatabaseSync(':memory:');
    const database = await migratedDatabase(sqlite);
    jest.mocked(getDatabase).mockResolvedValue(database);
  });

  afterEach(() => sqlite.close());

  it('preserves import order, task codes and WBS identifiers', async () => {
    const schedule = await scheduleRepository.createFromTasks('Test', 'test.xml', 'xml', [draft, { ...draft, name: 'Deliver' }]);
    const tasks = sqlite.prepare('SELECT name, task_code, wbs_id FROM schedule_tasks WHERE schedule_id = ? ORDER BY rowid').all(schedule.id);
    expect(tasks).toEqual([
      { name: 'Review draft', task_code: 'T-001', wbs_id: '2.1' },
      { name: 'Deliver', task_code: 'T-002', wbs_id: '2.2' },
    ]);
  });

  it('rolls back the schedule and earlier rows when a later task fails', async () => {
    sqlite.exec(`CREATE TRIGGER reject_task BEFORE INSERT ON schedule_tasks
      WHEN NEW.name = 'Reject' BEGIN SELECT RAISE(ABORT, 'Test failure'); END;`);
    await expect(scheduleRepository.createFromTasks('Test', 'test.xml', 'xml', [draft, { ...draft, name: 'Reject' }]))
      .rejects.toThrow('Test failure');
    expect(sqlite.prepare('SELECT id FROM schedules').all()).toEqual([]);
    expect(sqlite.prepare('SELECT id FROM schedule_tasks').all()).toEqual([]);
  });
});
