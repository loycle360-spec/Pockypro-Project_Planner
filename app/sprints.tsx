import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { CalendarDays, CheckCircle2, Circle, Plus } from 'lucide-react-native';
import { Button, Card, Field, Segmented, useTheme } from '@/components/ui';
import { sprintRepository } from '@/src/db/sprint-repository';
import { planningRepository } from '@/src/db/planning-repository';
import { taskRepository } from '@/src/db/task-repository';
import { addDays, formatDate, todayKey } from '@/src/lib/dates';
import { useProjectStore } from '@/src/stores/project-store';
import type { Sprint, SprintSnapshot, SprintStatus, Task } from '@/src/types/project';

const sprintStatuses: readonly SprintStatus[] = ['Planned', 'Active', 'Completed', 'Cancelled'];

export default function Sprints() {
  const c = useTheme();
  const { projects, load: loadProjects } = useProjectStore();
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [selected, setSelected] = useState<Sprint | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [assigned, setAssigned] = useState<Task[]>([]);
  const [history, setHistory] = useState<SprintSnapshot[]>([]);
  const [projectId, setProjectId] = useState('');
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [startDate, setStartDate] = useState(todayKey());
  const [endDate, setEndDate] = useState(addDays(todayKey(), 13));
  const [loading, setLoading] = useState(true);
  const [detailsState, setDetailsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const detailsReady = detailsState === 'ready';
  const selection = useRef<{ sprintId: string; ready: boolean } | null>(null);
  const pendingWrites = useRef(new Map<string, Promise<void>>());
  const listRequest = useRef(0);

  const loadDetails = useCallback(async (sprintId: string) => {
    const request = { sprintId, ready: false };
    selection.current = request;
    setDetailsState('loading');
    try {
      // If the user returns to a sprint while its write is running, read after the write settles.
      await pendingWrites.current.get(sprintId)?.catch(() => undefined);
      if (selection.current !== request) return;
      const current = await sprintRepository.get(sprintId);
      const [nextAssigned, nextTasks] = current
        ? await Promise.all([sprintRepository.listTasks(sprintId), taskRepository.list(current.projectId), planningRepository.recordSprintSnapshot(sprintId)])
        : [[], []];
      const nextHistory = current ? await planningRepository.sprintHistory(sprintId) : [];
      if (selection.current !== request) return;
      if (!current) selection.current = null;
      setSelected(current);
      setAssigned(nextAssigned);
      setTasks(nextTasks);
      setHistory(nextHistory);
      request.ready = current !== null;
      setDetailsState(request.ready ? 'ready' : 'loading');
    } catch {
      if (selection.current === request) setDetailsState('error');
    }
  }, []);

  const refreshList = useCallback(async () => {
    const request = ++listRequest.current;
    try {
      const rows = await sprintRepository.list();
      if (listRequest.current === request) setSprints(rows);
    } finally {
      if (listRequest.current === request) setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadProjects();
    setLoading(true);
    void refreshList().catch(() => Alert.alert('Unable to load sprints', 'Your saved project data remains on this device.'));
    const sprintId = selection.current?.sprintId;
    if (sprintId) void loadDetails(sprintId);
  }, [loadProjects, refreshList, loadDetails]));
  useEffect(() => {
    if (!projectId && projects.length) {
      const timer = setTimeout(() => setProjectId(projects.find((project) => !project.archived)?.id ?? ''), 0);
      return () => clearTimeout(timer);
    }
  }, [projects, projectId]);

  const chooseSprint = (sprint: Sprint) => {
    setSelected(sprint);
    setAssigned([]);
    setTasks([]);
    setHistory([]);
    void loadDetails(sprint.id);
  };
  const createSprint = async () => {
    if (!projectId) { Alert.alert('Select a project', 'Create a project before creating a sprint.'); return; }
    const previousSelection = selection.current;
    try {
      const created = await sprintRepository.create(projectId, { name, goal, startDate, endDate });
      setName(''); setGoal('');
      if (selection.current === previousSelection) chooseSprint(created);
      await refreshList();
    } catch (error) { Alert.alert('Could not create sprint', error instanceof Error ? error.message : 'Check the sprint details and try again.'); }
  };

  const updateSprint = async (write: (sprintId: string) => Promise<void>, errorTitle: string, updateList = false) => {
    const request = selection.current;
    if (!request?.ready || request.sprintId !== selected?.id) return;
    const { sprintId } = request;
    request.ready = false;
    setDetailsState('loading');
    const pending = write(sprintId);
    pendingWrites.current.set(sprintId, pending);
    try {
      await pending;
    } catch (error) {
      if (selection.current === request) {
        request.ready = true;
        setDetailsState('ready');
        Alert.alert(errorTitle, error instanceof Error ? error.message : 'Please try again.');
      }
      return;
    } finally {
      pendingWrites.current.delete(sprintId);
    }
    if (selection.current === request) void loadDetails(sprintId);
    if (updateList) {
      try { await refreshList(); }
      catch { Alert.alert('Unable to load sprints', 'Your sprint status was saved.'); }
    }
  };
  const changeStatus = (status: SprintStatus) =>
    updateSprint((sprintId) => sprintRepository.setStatus(sprintId, status), 'Unable to update sprint', true);
  const addTask = (task: Task) =>
    updateSprint((sprintId) => sprintRepository.addTask(sprintId, task.id), 'Task not added');
  const removeTask = (task: Task) =>
    updateSprint((sprintId) => sprintRepository.removeTask(sprintId, task.id), 'Task not removed');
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
      <Segmented label="Sprint status" options={sprintStatuses} value={selected.status} disabled={!detailsReady} onChange={(value) => void changeStatus(value)} />
      {!detailsReady ? <Text style={{ color: c.muted }} accessibilityLiveRegion="polite">{detailsState === 'error' ? 'Could not load details. Open the sprint again to retry.' : 'Loading sprint details…'}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Sprint progress</Text><Text style={{ color: c.text, fontWeight: '800' }}>{done}/{assigned.length} tasks · {percent}%</Text></View>
      <View style={{ height: 9, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}><View style={{ height: '100%', width: `${percent}%`, backgroundColor: c.success }} /></View>
      <Text style={{ color: c.text, fontWeight: '800' }}>Sprint burndown history</Text>
      {history.length > 1 ? history.map((point) => <View key={point.snapshotDate} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}><Text style={{ color: c.muted, fontSize: 11 }}>{formatDate(point.snapshotDate)}</Text><Text style={{ color: c.text, fontSize: 11, fontWeight: '700' }}>{point.totalTasks - point.completedTasks} remaining · {point.completedHours.toFixed(1)} h complete</Text></View>) : <Text style={{ color: c.muted, fontSize: 11 }}>Daily history builds as tasks are added, completed or removed on different days. Historical velocity is not available until multiple dated snapshots exist.</Text>}
      <Text style={{ color: c.text, fontWeight: '800' }}>Sprint backlog</Text>
      {assigned.length ? assigned.map((task) => <View key={task.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: c.border }}><CheckCircle2 color={task.status === 'Done' ? c.success : c.muted} size={17} /><View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: '600' }}>{task.taskCode} · {task.title}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{task.status} · {task.plannedHours} planned hours</Text></View><Button title="Remove" compact variant="tertiary" disabled={!detailsReady} onPress={() => void removeTask(task)} /></View>) : detailsReady ? <Text style={{ color: c.muted }}>No tasks assigned to this sprint yet.</Text> : null}
      <Text style={{ color: c.text, fontWeight: '800', marginTop: 6 }}>Add project tasks</Text>
      {available.length ? available.map((task) => <View key={task.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}><Circle color={c.muted} size={16} /><View style={{ flex: 1 }}><Text style={{ color: c.text, fontSize: 12 }}>{task.taskCode} · {task.title}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{task.status}</Text></View><Button title="Add" compact variant="secondary" disabled={!detailsReady} onPress={() => void addTask(task)} /></View>) : detailsReady ? <Text style={{ color: c.muted }}>All project tasks are already in this sprint, or there are no tasks available.</Text> : null}
      <Text style={{ color: c.muted, fontSize: 11 }}>A task can belong to only one open sprint at a time. Completed or cancelled sprints are closed to new tasks.</Text>
    </Card> : null}
  </ScrollView>;
}
