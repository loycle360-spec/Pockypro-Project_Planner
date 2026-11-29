import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { CalendarDays, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react-native';
import { Button, Card, Field, Segmented, useTheme } from '@/components/ui';
import { sprintRepository } from '@/src/db/sprint-repository';
import { taskRepository } from '@/src/db/task-repository';
import { addDays, formatDate, todayKey } from '@/src/lib/dates';
import { useProjectStore } from '@/src/stores/project-store';
import type { Sprint, SprintStatus, Task } from '@/src/types/project';

const sprintStatuses: readonly SprintStatus[] = ['Planned', 'Active', 'Completed', 'Cancelled'];

export default function Sprints() {
  const c = useTheme();
  const { projects, load: loadProjects } = useProjectStore();
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [selected, setSelected] = useState<Sprint | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [assigned, setAssigned] = useState<Task[]>([]);
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState(todayKey());
  const [endDate, setEndDate] = useState(addDays(todayKey(), 13));
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await sprintRepository.list();
      setSprints(rows);
      if (!projectId && projects[0]) setProjectId(projects[0].id);
      if (selected) {
        const current = await sprintRepository.get(selected.id);
        if (current) {
          setSelected(current);
          setAssigned(await sprintRepository.listTasks(current.id));
          setTasks(await taskRepository.list(current.projectId));
        }
      }
    } catch { Alert.alert('Unable to load sprints', 'Your saved project data remains on this device.'); }
    finally { setLoading(false); }
  }, [selected?.id]);
  useFocusEffect(useCallback(() => { void loadProjects(); void refresh(); }, [loadProjects, refresh]));
  useEffect(() => { if (!projectId && projects.length) setProjectId(projects.find((project) => !project.archived)?.id ?? ''); }, [projects, projectId]);

  const chooseSprint = async (sprint: Sprint) => {
    setSelected(sprint);
    setAssigned(await sprintRepository.listTasks(sprint.id));
    setTasks(await taskRepository.list(sprint.projectId));
  };
  const createSprint = async () => {
    if (!projectId) { Alert.alert('Select a project', 'Create a project before creating a sprint.'); return; }
    try {
      const created = await sprintRepository.create(projectId, { name, goal, startDate, endDate });
      setName(''); setGoal('');
      setSprints(await sprintRepository.list());
      await chooseSprint(created);
    } catch (error) { Alert.alert('Could not create sprint', error instanceof Error ? error.message : 'Check the sprint details and try again.'); }
  };
  const changeStatus = async (status: SprintStatus) => {
    if (!selected) return;
    try { await sprintRepository.setStatus(selected.id, status); const next = { ...selected, status }; setSelected(next); setSprints(await sprintRepository.list()); }
    catch { Alert.alert('Unable to update sprint', 'Please try again.'); }
  };
  const addTask = async (task: Task) => {
    if (!selected) return;
    try { await sprintRepository.addTask(selected.id, task.id); setAssigned(await sprintRepository.listTasks(selected.id)); }
    catch (error) { Alert.alert('Task not added', error instanceof Error ? error.message : 'Please try again.'); }
  };
  const removeTask = async (task: Task) => {
    if (!selected) return;
    await sprintRepository.removeTask(selected.id, task.id);
    setAssigned(await sprintRepository.listTasks(selected.id));
  };
  const assignedIds = useMemo(() => new Set(assigned.map((task) => task.id)), [assigned]);
  const available = tasks.filter((task) => !assignedIds.has(task.id));
  const done = assigned.filter((task) => task.status === 'Done').length;
  const percent = assigned.length ? Math.round(done / assigned.length * 100) : 0;

  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 16, gap: 14, backgroundColor: c.background, flexGrow: 1, paddingBottom: 30 }}>
    <View style={{ gap: 4 }}><Text style={{ color: c.primary, fontWeight: '800', fontSize: 11, letterSpacing: 1 }}>AGILE DELIVERY</Text><Text selectable style={{ color: c.text, fontSize: 28, fontWeight: '800' }}>Sprint management</Text><Text selectable style={{ color: c.muted }}>Plan a timeboxed iteration and track its work using your existing project tasks.</Text></View>
    <Card>
      <Text style={{ color: c.text, fontWeight: '800', fontSize: 17 }}>Create a sprint</Text>
      <Text style={{ color: c.muted, fontSize: 12 }}>Sprints are optional and can be used alongside predictive or hybrid project plans.</Text>
      <Text style={{ color: c.text, fontWeight: '700', fontSize: 12 }}>Project</Text>
      {projects.length ? <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ gap: 8 }}>{projects.filter((project) => !project.archived).map((project) => <Button key={project.id} title={project.name} compact variant={projectId === project.id ? 'primary' : 'secondary'} onPress={() => setProjectId(project.id)} />)}</ScrollView> : <Text style={{ color: c.muted }}>Create a project first.</Text>}
      <Field label="Sprint name" value={name} onChangeText={setName} placeholder="e.g. Sprint 1" />
      <Field label="Sprint goal" value={goal} onChangeText={setGoal} placeholder="What should this sprint deliver?" multiline />
      <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Field label="Start date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} /></View><View style={{ flex: 1 }}><Field label="End date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} /></View></View>
      <Button title="Create sprint" icon={<Plus color={c.primaryText} size={17} />} onPress={() => void createSprint()} disabled={!projects.some((project) => project.id === projectId && !project.archived) || !name.trim()} />
    </Card>
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>Saved sprints</Text>
      {loading ? <Text style={{ color: c.muted }}>Loading sprints…</Text> : sprints.length ? sprints.map((sprint) => <Card key={sprint.id}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: '800' }}>{sprint.name}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{projects.find((project) => project.id === sprint.projectId)?.name ?? 'Project'} · {formatDate(sprint.startDate)} – {formatDate(sprint.endDate)}</Text></View><Button title={selected?.id === sprint.id ? 'Selected' : 'Open'} compact variant={selected?.id === sprint.id ? 'primary' : 'secondary'} onPress={() => void chooseSprint(sprint)} /></View>
        {sprint.goal ? <Text style={{ color: c.muted, fontSize: 12 }}>{sprint.goal}</Text> : null}
      </Card>) : <Card><Text style={{ color: c.muted }}>No sprints yet. Create one above to start planning iterations.</Text></Card>}
    </View>
    {selected ? <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><CalendarDays color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 18, fontWeight: '800', flex: 1 }}>{selected.name}</Text></View>
      <Text style={{ color: c.muted, fontSize: 12 }}>{selected.goal || 'No sprint goal entered.'}</Text>
      <Segmented label="Sprint status" options={sprintStatuses} value={selected.status} onChange={(value) => void changeStatus(value)} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Sprint progress</Text><Text style={{ color: c.text, fontWeight: '800' }}>{done}/{assigned.length} tasks · {percent}%</Text></View>
      <View style={{ height: 9, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}><View style={{ height: '100%', width: `${percent}%`, backgroundColor: c.success }} /></View>
      <Text style={{ color: c.text, fontWeight: '800' }}>Sprint backlog</Text>
      {assigned.length ? assigned.map((task) => <View key={task.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: c.border }}><CheckCircle2 color={task.status === 'Done' ? c.success : c.muted} size={17} /><View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: '600' }}>{task.taskCode} · {task.title}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{task.status} · {task.plannedHours} planned hours</Text></View><Button title="Remove" compact variant="tertiary" onPress={() => void removeTask(task)} /></View>) : <Text style={{ color: c.muted }}>No tasks assigned to this sprint yet.</Text>}
      <Text style={{ color: c.text, fontWeight: '800', marginTop: 6 }}>Add project tasks</Text>
      {available.length ? available.map((task) => <View key={task.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}><Circle color={c.muted} size={16} /><View style={{ flex: 1 }}><Text style={{ color: c.text, fontSize: 12 }}>{task.taskCode} · {task.title}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{task.status}</Text></View><Button title="Add" compact variant="secondary" onPress={() => void addTask(task)} /></View>) : <Text style={{ color: c.muted }}>All project tasks are already in this sprint, or there are no tasks available.</Text>}
      <Text style={{ color: c.muted, fontSize: 11 }}>A task can belong to only one open sprint at a time. Completed or cancelled sprints are closed to new tasks.</Text>
    </Card> : null}
  </ScrollView>;
}
