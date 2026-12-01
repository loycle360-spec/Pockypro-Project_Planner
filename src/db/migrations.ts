import type * as SQLite from 'expo-sqlite';

export async function migrateDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  await database.execAsync('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY);');
  const migration = await database.getFirstAsync<{ version: number }>('SELECT MAX(version) AS version FROM schema_migrations');
  let version = migration?.version ?? 0;

  if (version === 0) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`CREATE TABLE projects (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', purpose TEXT NOT NULL DEFAULT '', problem TEXT NOT NULL DEFAULT '', objectives TEXT NOT NULL DEFAULT '', success_criteria TEXT NOT NULL DEFAULT '', sponsor TEXT NOT NULL DEFAULT '', project_manager TEXT NOT NULL DEFAULT '', start_date TEXT, target_date TEXT, methodology TEXT NOT NULL, status TEXT NOT NULL, priority TEXT NOT NULL, health TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE TABLE app_settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE TABLE tasks (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, task_code TEXT NOT NULL, wbs_id TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL, due_date TEXT, completed_at TEXT);
      CREATE TABLE milestones (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL, target_date TEXT, status TEXT NOT NULL);
      CREATE TABLE risks (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, risk TEXT NOT NULL, probability INTEGER NOT NULL, impact INTEGER NOT NULL, status TEXT NOT NULL);
      CREATE TABLE issues (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, title TEXT NOT NULL, priority TEXT NOT NULL, status TEXT NOT NULL);
      CREATE TABLE stakeholders (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL, role TEXT NOT NULL DEFAULT '');
      CREATE TABLE notes (id TEXT PRIMARY KEY NOT NULL, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, body TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE task_dependencies (task_id TEXT NOT NULL, depends_on_task_id TEXT NOT NULL, PRIMARY KEY(task_id, depends_on_task_id));
      CREATE TABLE project_settings (project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(project_id, key));
      INSERT INTO schema_migrations(version) VALUES (2);`);
    });
    version = 2;
  }

  if (version < 2) {
    await database.withTransactionAsync(async () => {
      await database.execAsync('ALTER TABLE tasks ADD COLUMN task_code TEXT; ALTER TABLE tasks ADD COLUMN wbs_id TEXT;');
      const projects = await database.getAllAsync<{ project_id: string }>('SELECT DISTINCT project_id FROM tasks');
      for (const project of projects) {
        const tasks = await database.getAllAsync<{ id: string }>('SELECT id FROM tasks WHERE project_id = ? ORDER BY rowid', [project.project_id]);
        for (const [index, task] of tasks.entries()) {
          await database.runAsync('UPDATE tasks SET task_code = ?, wbs_id = ? WHERE id = ?', [`T-${String(index + 1).padStart(3, '0')}`, `1.${index + 1}`, task.id]);
        }
      }
      await database.runAsync('INSERT INTO schema_migrations(version) VALUES (2)');
    });
    version = 2;
  }

  if (version < 3) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`CREATE TABLE task_sequences (
        project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        last_number INTEGER NOT NULL
      );
      INSERT INTO task_sequences (project_id, last_number)
        SELECT project_id, MAX(CAST(SUBSTR(task_code, 3) AS INTEGER))
        FROM tasks GROUP BY project_id;
      CREATE INDEX idx_projects_archived_updated ON projects(archived, updated_at DESC);
      CREATE INDEX idx_tasks_project_due ON tasks(project_id, due_date);
      CREATE INDEX idx_tasks_project_status_due ON tasks(project_id, status, due_date);
      CREATE INDEX idx_milestones_project_date ON milestones(project_id, target_date);
      CREATE INDEX idx_milestones_project_status_date ON milestones(project_id, status, target_date);
      CREATE INDEX idx_risks_project_status_probability_impact ON risks(project_id, status, probability, impact);
      CREATE INDEX idx_issues_project_status_priority ON issues(project_id, status, priority);
      CREATE INDEX idx_stakeholders_project_name ON stakeholders(project_id, name);
      CREATE INDEX idx_notes_project_created ON notes(project_id, created_at DESC);
      INSERT INTO schema_migrations(version) VALUES (3);`);
    });
    version = 3;
  }

  if (version < 4) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`CREATE TABLE schedules (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL, file_name TEXT NOT NULL, format TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE TABLE schedule_tasks (id TEXT PRIMARY KEY NOT NULL, schedule_id TEXT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE, task_code TEXT NOT NULL, wbs_id TEXT NOT NULL, name TEXT NOT NULL, start_date TEXT, finish_date TEXT, duration_days INTEGER NOT NULL DEFAULT 1, progress INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '', outline_level INTEGER NOT NULL DEFAULT 0, is_milestone INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE schedule_dependencies (task_id TEXT NOT NULL REFERENCES schedule_tasks(id) ON DELETE CASCADE, depends_on_task_id TEXT NOT NULL REFERENCES schedule_tasks(id) ON DELETE CASCADE, dependency_type TEXT NOT NULL DEFAULT 'FS', lag_days INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(task_id, depends_on_task_id));
        CREATE INDEX idx_schedules_updated ON schedules(updated_at DESC);
        CREATE INDEX idx_schedule_tasks_schedule ON schedule_tasks(schedule_id);
        INSERT INTO schema_migrations(version) VALUES (4);`);
    });
  }

  if (version < 5) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`ALTER TABLE tasks ADD COLUMN planned_start TEXT NOT NULL DEFAULT '';
        ALTER TABLE tasks ADD COLUMN planned_finish TEXT NOT NULL DEFAULT '';
        ALTER TABLE tasks ADD COLUMN duration_value REAL NOT NULL DEFAULT 1;
        ALTER TABLE tasks ADD COLUMN duration_unit TEXT NOT NULL DEFAULT 'days';
        ALTER TABLE tasks ADD COLUMN planned_hours REAL NOT NULL DEFAULT 0;
        ALTER TABLE tasks ADD COLUMN planned_cost REAL NOT NULL DEFAULT 0;
        UPDATE tasks SET planned_start = COALESCE(NULLIF(due_date, ''), date('now')), planned_finish = COALESCE(NULLIF(due_date, ''), date('now')) WHERE planned_start = '' OR planned_finish = '';
        CREATE TABLE task_resources (id TEXT PRIMARY KEY NOT NULL, task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, resource_name TEXT NOT NULL, man_hours REAL NOT NULL DEFAULT 0, cost REAL NOT NULL DEFAULT 0);
        CREATE INDEX idx_task_resources_project ON task_resources(project_id);
        INSERT INTO schema_migrations(version) VALUES (5);`);
    });
  }

  if (version < 6) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`CREATE TABLE sprints (
          id TEXT PRIMARY KEY NOT NULL,
          project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          goal TEXT NOT NULL DEFAULT '',
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Planned',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE sprint_tasks (
          sprint_id TEXT NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
          task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
          added_at TEXT NOT NULL,
          PRIMARY KEY(sprint_id, task_id)
        );
        CREATE TABLE activity_log (
          id TEXT PRIMARY KEY NOT NULL,
          project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          action TEXT NOT NULL,
          summary TEXT NOT NULL,
          occurred_at TEXT NOT NULL
        );
        CREATE INDEX idx_sprints_project_dates ON sprints(project_id, start_date, end_date);
        CREATE INDEX idx_sprint_tasks_task ON sprint_tasks(task_id);
        CREATE INDEX idx_activity_project_date ON activity_log(project_id, occurred_at DESC);
        CREATE TRIGGER trg_task_created_activity AFTER INSERT ON tasks
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'task', NEW.id, 'created', 'Task created: ' || NEW.title, datetime('now'));
        END;
        CREATE TRIGGER trg_task_status_activity AFTER UPDATE OF status ON tasks
        WHEN OLD.status != NEW.status
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'task', NEW.id, 'status_changed', 'Task status changed: ' || NEW.title || ' (' || OLD.status || ' → ' || NEW.status || ')', datetime('now'));
        END;
        CREATE TRIGGER trg_milestone_created_activity AFTER INSERT ON milestones
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'milestone', NEW.id, 'created', 'Milestone created: ' || NEW.name, datetime('now'));
        END;
        CREATE TRIGGER trg_risk_created_activity AFTER INSERT ON risks
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'risk', NEW.id, 'created', 'Risk recorded: ' || NEW.risk, datetime('now'));
        END;
        CREATE TRIGGER trg_risk_status_activity AFTER UPDATE OF status ON risks
        WHEN OLD.status != NEW.status
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'risk', NEW.id, 'status_changed', 'Risk status changed: ' || NEW.risk || ' (' || OLD.status || ' → ' || NEW.status || ')', datetime('now'));
        END;
        CREATE TRIGGER trg_milestone_status_activity AFTER UPDATE OF status ON milestones
        WHEN OLD.status != NEW.status
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'milestone', NEW.id, 'status_changed', 'Milestone status changed: ' || NEW.name || ' (' || OLD.status || ' → ' || NEW.status || ')', datetime('now'));
        END;
        CREATE TRIGGER trg_issue_created_activity AFTER INSERT ON issues
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'issue', NEW.id, 'created', 'Issue recorded: ' || NEW.title, datetime('now'));
        END;
        CREATE TRIGGER trg_issue_status_activity AFTER UPDATE OF status ON issues
        WHEN OLD.status != NEW.status
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'issue', NEW.id, 'status_changed', 'Issue status changed: ' || NEW.title || ' (' || OLD.status || ' → ' || NEW.status || ')', datetime('now'));
        END;
        CREATE TRIGGER trg_resource_allocation_activity AFTER INSERT ON task_resources
        BEGIN
          INSERT INTO activity_log(id, project_id, entity_type, entity_id, action, summary, occurred_at)
          VALUES (lower(hex(randomblob(16))), NEW.project_id, 'resource', NEW.id, 'allocated', 'Resource allocated to task: ' || NEW.resource_name, datetime('now'));
        END;
        INSERT INTO schema_migrations(version) VALUES (6);`);
    });
    version = 6;
  }

  if (version < 7) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`CREATE TABLE resource_profiles (
          resource_name TEXT PRIMARY KEY NOT NULL,
          weekly_capacity_hours REAL NOT NULL CHECK (weekly_capacity_hours >= 0),
          working_days_per_week INTEGER NOT NULL DEFAULT 5 CHECK (working_days_per_week BETWEEN 1 AND 7),
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE sprint_snapshots (
          id TEXT PRIMARY KEY NOT NULL,
          sprint_id TEXT NOT NULL REFERENCES sprints(id) ON DELETE CASCADE,
          snapshot_date TEXT NOT NULL,
          total_tasks INTEGER NOT NULL,
          completed_tasks INTEGER NOT NULL,
          planned_hours REAL NOT NULL,
          completed_hours REAL NOT NULL,
          UNIQUE(sprint_id, snapshot_date)
        );
        CREATE INDEX idx_sprint_snapshots_date ON sprint_snapshots(sprint_id, snapshot_date);
        INSERT INTO schema_migrations(version) VALUES (7);`);
    });
    version = 7;
  }

  if (version < 8) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(`CREATE TRIGGER trg_sprint_snapshot_task_status AFTER UPDATE OF status ON tasks
        WHEN OLD.status != NEW.status
        BEGIN
          INSERT INTO sprint_snapshots(id,sprint_id,snapshot_date,total_tasks,completed_tasks,planned_hours,completed_hours)
          SELECT lower(hex(randomblob(16))), s.id, date('now','localtime'), COUNT(*),
            SUM(CASE WHEN t.status='Done' THEN 1 ELSE 0 END), COALESCE(SUM(t.planned_hours),0),
            COALESCE(SUM(CASE WHEN t.status='Done' THEN t.planned_hours ELSE 0 END),0)
          FROM sprint_tasks st JOIN sprints s ON s.id=st.sprint_id JOIN tasks t ON t.id=st.task_id
          WHERE st.sprint_id IN (SELECT sprint_id FROM sprint_tasks WHERE task_id=NEW.id)
          GROUP BY s.id
          ON CONFLICT(sprint_id,snapshot_date) DO UPDATE SET total_tasks=excluded.total_tasks, completed_tasks=excluded.completed_tasks, planned_hours=excluded.planned_hours, completed_hours=excluded.completed_hours;
        END;
        CREATE TRIGGER trg_sprint_snapshot_task_added AFTER INSERT ON sprint_tasks
        BEGIN
          INSERT INTO sprint_snapshots(id,sprint_id,snapshot_date,total_tasks,completed_tasks,planned_hours,completed_hours)
          SELECT lower(hex(randomblob(16))), s.id, date('now','localtime'), COUNT(*),
            SUM(CASE WHEN t.status='Done' THEN 1 ELSE 0 END), COALESCE(SUM(t.planned_hours),0),
            COALESCE(SUM(CASE WHEN t.status='Done' THEN t.planned_hours ELSE 0 END),0)
          FROM sprint_tasks st JOIN sprints s ON s.id=st.sprint_id JOIN tasks t ON t.id=st.task_id
          WHERE st.sprint_id=NEW.sprint_id GROUP BY s.id
          ON CONFLICT(sprint_id,snapshot_date) DO UPDATE SET total_tasks=excluded.total_tasks, completed_tasks=excluded.completed_tasks, planned_hours=excluded.planned_hours, completed_hours=excluded.completed_hours;
        END;
        CREATE TRIGGER trg_sprint_snapshot_task_removed AFTER DELETE ON sprint_tasks
        BEGIN
          INSERT INTO sprint_snapshots(id,sprint_id,snapshot_date,total_tasks,completed_tasks,planned_hours,completed_hours)
          SELECT lower(hex(randomblob(16))), s.id, date('now','localtime'), COUNT(*),
            COALESCE(SUM(CASE WHEN t.status='Done' THEN 1 ELSE 0 END),0), COALESCE(SUM(t.planned_hours),0),
            COALESCE(SUM(CASE WHEN t.status='Done' THEN t.planned_hours ELSE 0 END),0)
          FROM sprints s LEFT JOIN sprint_tasks st ON st.sprint_id=s.id LEFT JOIN tasks t ON t.id=st.task_id
          WHERE s.id=OLD.sprint_id GROUP BY s.id
          ON CONFLICT(sprint_id,snapshot_date) DO UPDATE SET total_tasks=excluded.total_tasks, completed_tasks=excluded.completed_tasks, planned_hours=excluded.planned_hours, completed_hours=excluded.completed_hours;
        END;
        INSERT INTO schema_migrations(version) VALUES (8);`);
    });
    version = 8;
  }

}
