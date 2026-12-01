import { getDatabase } from '@/src/db/database';
import type { ActivityEntry } from '@/src/types/project';

type ActivityRow = { id: string; project_id: string; entity_type: string; entity_id: string; action: string; summary: string; occurred_at: string };
const mapRow = (row: ActivityRow): ActivityEntry => ({ id: row.id, projectId: row.project_id, entityType: row.entity_type, entityId: row.entity_id, action: row.action, summary: row.summary, occurredAt: row.occurred_at });

export const activityRepository = {
  async list(projectId?: string, limit = 30): Promise<ActivityEntry[]> {
    const db = await getDatabase();
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const rows = projectId
      ? await db.getAllAsync<ActivityRow>('SELECT * FROM activity_log WHERE project_id = ? ORDER BY occurred_at DESC LIMIT ?', [projectId, safeLimit])
      : await db.getAllAsync<ActivityRow>('SELECT * FROM activity_log ORDER BY occurred_at DESC LIMIT ?', [safeLimit]);
    return rows.map(mapRow);
  },
};
