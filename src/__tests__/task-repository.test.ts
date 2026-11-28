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
