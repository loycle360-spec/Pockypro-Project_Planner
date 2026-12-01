/// <reference types="node" />
import { DatabaseSync } from 'node:sqlite';
import { migratedDatabase } from './sqlite-fixture';
import { getDatabase } from '@/src/db/database';
import { taskRepository } from '@/src/db/task-repository';

jest.mock('@/src/db/database', () => ({ getDatabase: jest.fn() }));

describe('taskRepository.create', () => {
  it('rejects a missing project before allocating a task number', async () => {
    const fakeTransaction = {
      getFirstAsync: jest.fn().mockResolvedValue(null),
      runAsync: jest.fn(),
    };
    const database = {
      withExclusiveTransactionAsync: jest.fn(
        async (callback: (transaction: typeof fakeTransaction) => Promise<void>) => callback(fakeTransaction),
      ),
    };
    jest.mocked(getDatabase).mockResolvedValue(database as unknown as Awaited<ReturnType<typeof getDatabase>>);

    await expect(
      taskRepository.create('missing-project', { title: 'Draft charter', dueDate: null }),
    ).rejects.toThrow('Project not found.');

    expect(fakeTransaction.getFirstAsync).toHaveBeenCalledTimes(1);
    expect(fakeTransaction.getFirstAsync).toHaveBeenCalledWith(
      'SELECT id FROM projects WHERE id = ?',
      ['missing-project'],
    );
    expect(fakeTransaction.runAsync).not.toHaveBeenCalled();
  });
});

it('rolls back a failed resource allocation without consuming the task number', async () => {
  const sqlite = new DatabaseSync(':memory:');
  try {
    jest.mocked(getDatabase).mockResolvedValue(await migratedDatabase(sqlite));
    sqlite.exec(`INSERT INTO projects (id, name, methodology, status, priority, health, created_at, updated_at)
      VALUES ('project', 'Plan', 'Hybrid', 'Planning', 'Medium', 'Healthy', '', '');
      CREATE TRIGGER reject_resource BEFORE INSERT ON task_resources
      WHEN NEW.resource_name = 'Rejected'
      BEGIN SELECT RAISE(ABORT, 'Resource write failed'); END;`);
    const draft = { title: 'Draft charter', dueDate: null, plannedHours: 3, plannedCost: 12 };
    await expect(taskRepository.create('project', draft, 'Rejected')).rejects.toThrow('Resource write failed');
    expect(sqlite.prepare('SELECT id FROM tasks').all()).toEqual([]);
    expect(sqlite.prepare("SELECT * FROM activity_log WHERE project_id = 'project'").all()).toEqual([]);

    const task = await taskRepository.create('project', draft, '  Alex  ');
    expect(task.taskCode).toBe('T-001');
    await expect(taskRepository.listResources(task.id)).resolves.toMatchObject([
      { taskId: task.id, resourceName: 'Alex', manHours: 3, cost: 12 },
    ]);
  } finally {
    sqlite.close();
  }
});
