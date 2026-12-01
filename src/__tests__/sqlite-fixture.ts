/// <reference types="node" />
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { migrateDatabase } from '@/src/db/migrations';

export async function migratedDatabase(sqlite: DatabaseSync) {
  const transaction = async (work: () => Promise<void>) => {
    sqlite.exec('BEGIN');
    try {
      await work();
      sqlite.exec('COMMIT');
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  };
  const connection = {
    getFirstAsync: async (sql: string, params: SQLInputValue[] = []) => sqlite.prepare(sql).get(...params),
    getAllAsync: async (sql: string, params: SQLInputValue[] = []) => sqlite.prepare(sql).all(...params),
    runAsync: async (sql: string, params: SQLInputValue[]) => sqlite.prepare(sql).run(...params),
    prepareAsync: async (sql: string) => {
      const statement = sqlite.prepare(sql);
      return { executeAsync: async (params: SQLInputValue[]) => statement.run(...params), finalizeAsync: async () => {} };
    },
  };
  const db = {
    ...connection,
    execAsync: async (sql: string) => sqlite.exec(sql),
    withTransactionAsync: transaction,
    withExclusiveTransactionAsync: (work: (tx: typeof connection) => Promise<void>) =>
      transaction(() => work(connection)),
  };
  const database = db as unknown as SQLiteDatabase;
  await migrateDatabase(database);
  return database;
}
