import { js2xml, xml2js } from 'xml-js';
import type { ScheduleTaskDraft } from '@/src/types/schedule';

function text(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && '_text' in value && typeof value._text === 'string') return value._text;
  return '';
}

function numberValue(value: unknown, fallback = 0) {
  const parsed = Number(text(value));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function dateValue(value: unknown): string | null {
  const raw = text(value);
  return raw ? raw.slice(0, 10) : null;
}

function childArray(value: unknown): Record<string, unknown>[] {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return values.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
}

export function parseProjectXml(xml: string): ScheduleTaskDraft[] {
  const root = xml2js(xml, { compact: true }) as Record<string, unknown>;
  const project = (root.Project ?? {}) as Record<string, unknown>;
  const tasksNode = (project.Tasks ?? {}) as Record<string, unknown>;
  return childArray(tasksNode.Task).filter((task) => text(task.Name)).map((task) => {
    const duration = text(task.Duration).match(/PT(?:(\d+(?:\.\d+)?)H)?/i);
    const durationDays = duration ? Math.max(1, Math.round((Number(duration[1] ?? 8) / 8))) : 1;
    const progress = Math.max(0, Math.min(100, numberValue(task.PercentComplete)));
    return {
      name: text(task.Name).trim(),
      startDate: dateValue(task.Start),
      finishDate: dateValue(task.Finish),
      durationDays,
      progress,
      notes: text(task.Notes).trim(),
      outlineLevel: Math.max(0, numberValue(task.OutlineLevel, 1) - 1),
      isMilestone: text(task.Milestone).toLowerCase() === '1' || text(task.Milestone).toLowerCase() === 'true',
    };
  });
}

export function exportProjectXml(name: string, tasks: { taskCode: string; name: string; startDate: string | null; finishDate: string | null; durationDays: number; progress: number; notes: string; outlineLevel: number; isMilestone: boolean }[]) {
  const taskNodes = tasks.map((task, index) => ({
    UID: { _text: String(index + 1) },
    ID: { _text: String(index + 1) },
    Name: { _text: task.name },
    OutlineLevel: { _text: String(task.outlineLevel + 1) },
    Start: task.startDate ? { _text: `${task.startDate}T08:00:00` } : undefined,
    Finish: task.finishDate ? { _text: `${task.finishDate}T17:00:00` } : undefined,
    Duration: { _text: `PT${Math.max(1, task.durationDays) * 8}H0M0S` },
    PercentComplete: { _text: String(task.progress) },
    Milestone: { _text: task.isMilestone ? '1' : '0' },
    Notes: task.notes ? { _text: task.notes } : undefined,
  }));
  return `<?xml version="1.0" encoding="UTF-8"?>\n${js2xml({ Project: { Name: { _text: name }, Tasks: { Task: taskNodes } } }, { compact: true, spaces: 2 })}`;
}
