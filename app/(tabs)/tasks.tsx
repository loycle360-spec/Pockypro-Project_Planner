import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import { CheckCircle2, Circle } from 'lucide-react-native';
import { Button, Card, Field, Segmented, TableHeader, useTheme } from '@/components/ui';
import { taskRepository } from '@/src/db/task-repository';
import { projectRepository } from '@/src/db/project-repository';
import { formatDate, isPast } from '@/src/lib/dates';
import type { TaskWithProject } from '@/src/types/project';

const filters = ['All', 'To Do', 'In Progress', 'Done', 'Overdue'] as const;

export default function Tasks() {
  const c = useTheme();
  const [tasks, setTasks] = useState<TaskWithProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof filters)[number]>('All');
  const load = useCallback(async () => { setLoading(true); setTasks(await taskRepository.listAllWithProject()); setLoading(false); }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const complete = async (task: TaskWithProject) => { await taskRepository.setStatus(task.id, task.status === 'Done' ? 'To Do' : 'Done'); await projectRepository.recalculateHealth(task.projectId); void load(); };
  const visible = useMemo(() => { const term = query.trim().toLowerCase(); return tasks.filter((task) => (!term || task.title.toLowerCase().includes(term) || task.projectName.toLowerCase().includes(term)) && (filter === 'All' || filter === task.status || (filter === 'Overdue' && Boolean(task.status !== 'Done' && task.dueDate && isPast(task.dueDate))))); }, [tasks, query, filter]);

  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 16, gap: 12, backgroundColor: c.background, flexGrow: 1 }}>
    {loading ? <ActivityIndicator color={c.primary} /> : null}
    {!loading && tasks.length ? <View style={{ gap: 10 }}><Field label="Search" value={query} onChangeText={setQuery} placeholder="Search tasks or projects" /><Segmented label="Show" options={filters} value={filter} onChange={setFilter} /></View> : null}
    {!loading && !tasks.length ? <Card><Text selectable style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>Your task list is empty.</Text><Text selectable style={{ color: c.muted }}>Add tasks to a project to begin tracking work and due dates.</Text><Button title="View Projects" variant="secondary" onPress={() => router.push('/(tabs)/projects')} /></Card> : null}
    {!loading && tasks.length && !visible.length ? <Card><Text selectable style={{ color: c.text, fontWeight: '700' }}>No tasks match this view.</Text><Text selectable style={{ color: c.muted }}>Try another search term or status filter.</Text><Button title="Clear filters" variant="tertiary" onPress={() => { setQuery(''); setFilter('All'); }} /></Card> : null}
    {visible.length ? <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ minWidth: 430 }}><View style={{ flex: 1 }}>
      <TableHeader columns={[{ label: 'Task ID', width: 72 }, { label: 'WBS ID', width: 64 }, { label: 'Task Name', flex: 1 }, { label: 'Planned', width: 176 }, { label: 'Effort', width: 92 }, { label: 'Due', width: 92 }]} />
      {visible.map((task) => { const late = Boolean(task.status !== 'Done' && task.dueDate && isPast(task.dueDate)); return <View key={task.id} style={{ flexDirection: 'row', alignItems: 'stretch', backgroundColor: c.surface, borderLeftWidth: 1, borderRightWidth: 1, borderBottomWidth: 1, borderColor: c.border }}>
        <Text style={{ width: 72, padding: 8, fontSize: 12, color: c.muted }}>{task.taskCode}</Text>
        <Text style={{ width: 64, padding: 8, fontSize: 12, color: c.muted, borderLeftWidth: 1, borderLeftColor: c.grid }}>{task.wbsId}</Text>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderLeftWidth: 1, borderLeftColor: c.grid }}><Pressable accessibilityRole="button" accessibilityLabel={`${task.status === 'Done' ? 'Reopen' : 'Complete'} ${task.title}`} onPress={() => void complete(task)} style={{ minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>{task.status === 'Done' ? <CheckCircle2 color={c.success} size={20} /> : <Circle color={late ? c.danger : c.muted} size={20} />}</Pressable><View style={{ flex: 1 }}><Text selectable style={{ color: late ? c.danger : c.text, fontSize: 13, fontWeight: '600', textDecorationLine: task.status === 'Done' ? 'line-through' : 'none' }}>{task.title}</Text><Link href={{ pathname: '/projects/[id]', params: { id: task.projectId } }}><Text style={{ color: c.primary, fontSize: 12 }}>{task.projectName} · {task.status}</Text></Link></View></View>
        <Text style={{ width: 176, padding: 8, fontSize: 12, color: c.text, borderLeftWidth: 1, borderLeftColor: c.grid }}>{formatDate(task.plannedStart)} → {formatDate(task.plannedFinish)}</Text>
        <Text style={{ width: 92, padding: 8, fontSize: 12, color: c.text, borderLeftWidth: 1, borderLeftColor: c.grid }}>{task.durationValue} {task.durationUnit} · {task.plannedHours}h</Text>
        <Text style={{ width: 92, padding: 8, fontSize: 12, color: late ? c.danger : c.text, borderLeftWidth: 1, borderLeftColor: c.grid }}>{task.dueDate ? formatDate(task.dueDate) : '—'}</Text>
      </View>; })}
    </View></ScrollView> : null}
  </ScrollView>;
}
