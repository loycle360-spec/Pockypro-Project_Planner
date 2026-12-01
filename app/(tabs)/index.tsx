import { ReactNode, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import { AlertTriangle, ArrowRight, CalendarDays, CheckCircle2, CircleAlert, FolderKanban, FolderPlus, ListPlus, ShieldAlert } from 'lucide-react-native';
import { Button, Card, HealthBadge, useTheme } from '@/components/ui';
import { dashboardRepository, type DashboardMetrics } from '@/src/db/dashboard-repository';
import { useProjectStore } from '@/src/stores/project-store';
import { taskRepository } from '@/src/db/task-repository';
import { formatDate, isPast, todayKey } from '@/src/lib/dates';
import type { TaskWithProject } from '@/src/types/project';
import Svg, { Circle } from 'react-native-svg';

function Metric({ label, value, tone, icon, featured = false, footnote }: { label: string; value: number; tone: string; icon: ReactNode; featured?: boolean; footnote?: string }) {
  const c = useTheme();
  return <View style={{ flex: 1, minWidth: 145, backgroundColor: featured ? c.primary : c.surface, borderRadius: 16, borderWidth: 1, borderColor: featured ? c.primary : c.border, padding: 14, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>{icon}<Text style={{ color: featured ? c.primaryText : c.muted, fontSize: 11, fontWeight: '800', letterSpacing: .5, flex: 1 }}>{label.toUpperCase()}</Text><ArrowRight color={featured ? c.primaryText : c.primary} size={16} /></View>
    <Text selectable style={{ color: featured ? c.primaryText : tone, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Text>
    {footnote ? <Text style={{ color: featured ? c.primaryText : c.muted, fontSize: 11 }}>{footnote}</Text> : null}
  </View>;
}

function ProgressBar({ value, color, track }: { value: number; color: string; track: string }) {
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: value }} style={{ height: 9, borderRadius: 99, overflow: 'hidden', backgroundColor: track }}><View style={{ width: `${Math.max(0, Math.min(100, value))}%`, height: '100%', borderRadius: 99, backgroundColor: color }} /></View>;
}

export default function Home() {
  const { projects, load } = useProjectStore();
  const c = useTheme();
  const [tasks, setTasks] = useState<TaskWithProject[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoadingDashboard(true);
    setDashboardError(null);
    try {
      const [, allTasks, dashboardMetrics] = await Promise.all([load(), taskRepository.listAllWithProject(), dashboardRepository.metrics()]);
      setTasks(allTasks);
      setMetrics(dashboardMetrics);
    } catch {
      setDashboardError('Some dashboard information could not be refreshed. Your offline data remains on this device.');
    } finally {
      setLoadingDashboard(false);
    }
  }, [load]);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  const active = projects.filter((p) => !p.archived && p.status !== 'Completed' && p.status !== 'Cancelled');
  const completedProjects = projects.filter((p) => !p.archived && p.status === 'Completed');
  const overdue = useMemo(() => tasks.filter((task) => task.status !== 'Done' && task.dueDate && isPast(task.dueDate)), [tasks]);
  const completedTasks = tasks.filter((task) => task.status === 'Done');
  const inProgressTasks = tasks.filter((task) => task.status === 'In Progress');
  const completionRate = tasks.length ? Math.round(completedTasks.length / tasks.length * 100) : 0;
  const attention = useMemo(() => {
    const dueSoon = tasks.filter((task) => task.status !== 'Done' && task.dueDate && !isPast(task.dueDate)).slice(0, 3);
    return [...overdue, ...dueSoon].slice(0, 5);
  }, [overdue, tasks]);
  const activity = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (6 - index));
      const key = todayKey(date);
      const count = completedTasks.filter((task) => task.completedAt && todayKey(new Date(task.completedAt)) === key).length;
      return { label: date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 1), fullDate: formatDate(key), count, key };
    });
  }, [completedTasks]);
  const maxActivity = Math.max(1, ...activity.map((day) => day.count));
  const quickAdd = (kind: 'task' | 'risk' | 'milestone') => { if (active[0]) router.push({ pathname: '/projects/[id]', params: { id: active[0].id, open: kind } }); else router.push('/projects/new'); };

  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 16, gap: 18, backgroundColor: c.background, flexGrow: 1, paddingBottom: 28 }}>
    <View style={{ gap: 5 }}>
      <Text selectable style={{ color: c.primary, fontSize: 12, fontWeight: '800', letterSpacing: 1.1 }}>POCKET PROJECT · ORIGENTEK</Text>
      <Text selectable style={{ color: c.text, fontSize: 30, fontWeight: '800', letterSpacing: -.6 }}>Project dashboard</Text>
      <Text selectable style={{ color: c.muted, fontSize: 14 }}>A clear view of your projects, delivery and next actions.</Text>
    </View>

    {dashboardError ? <Card><Text style={{ color: c.warning, fontWeight: '700' }}>{dashboardError}</Text></Card> : null}
    {loadingDashboard ? <ActivityIndicator color={c.primary} /> : null}

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      <Metric label="Total projects" value={projects.filter((p) => !p.archived).length} tone={c.primary} featured icon={<FolderPlus color={c.primaryText} size={18} />} footnote="Across your workspace" />
      <Metric label="Completed" value={completedProjects.length} tone={c.success} icon={<CheckCircle2 color={c.success} size={18} />} footnote="Projects delivered" />
      <Metric label="Running projects" value={metrics?.activeProjects ?? active.length} tone={c.primary} icon={<FolderKanban color={c.primary} size={18} />} footnote="Not completed or cancelled" />
      <Metric label="Overdue tasks" value={metrics?.overdueTasks ?? overdue.length} tone={overdue.length ? c.danger : c.success} icon={<CircleAlert color={overdue.length ? c.danger : c.success} size={18} />} footnote="Require attention" />
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text selectable style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>Task performance</Text><Text style={{ color: c.muted, fontSize: 12 }}>{tasks.length} total tasks</Text></View>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ width: 104, height: 104, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={104} height={104} viewBox="0 0 104 104" style={{ position: 'absolute' }}>
              <Circle cx={52} cy={52} r={43} stroke={c.tint} strokeWidth={10} fill="none" />
              <Circle cx={52} cy={52} r={43} stroke={c.success} strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={[270.18, 270.18]} strokeDashoffset={270.18 * (1 - completionRate / 100)} rotation={-90} origin="52, 52" />
            </Svg>
            <Text style={{ color: c.text, fontSize: 23, fontWeight: '800' }}>{completionRate}%</Text><Text style={{ color: c.muted, fontSize: 10 }}>Complete</Text>
          </View>
          <View style={{ flex: 1, gap: 9 }}>
            {[{ label: 'Done', value: completedTasks.length, color: c.success }, { label: 'In progress', value: inProgressTasks.length, color: c.primary }, { label: 'To do', value: tasks.length - completedTasks.length - inProgressTasks.length, color: c.muted }].map((item) => <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} /><Text style={{ color: c.muted, fontSize: 12 }}>{item.label}</Text></View><Text style={{ color: c.text, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{item.value}</Text></View>)}
          </View>
        </View>
        <ProgressBar value={completionRate} color={c.success} track={c.tint} />
      </Card>
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text selectable style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>Project activity</Text><Text style={{ color: c.muted, fontSize: 12 }}>Tasks completed · 7 days</Text></View>
      <Card>
        <View style={{ height: 116, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', gap: 10, paddingTop: 8 }}>
          {activity.map((day, index) => <View key={day.key} accessible accessibilityLabel={`${day.fullDate}: ${day.count} ${day.count === 1 ? 'task' : 'tasks'} completed`} style={{ flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 7 }}>
            <View style={{ flex: 1, width: '100%', justifyContent: 'flex-end', alignItems: 'center' }}><View style={{ width: '70%', minHeight: 5, height: `${Math.max(5, day.count / maxActivity * 88)}%`, borderRadius: 12, backgroundColor: index === 6 ? c.primary : c.tint, borderWidth: 1, borderColor: index === 6 ? c.primary : c.success }} /></View>
            <Text style={{ color: c.muted, fontSize: 11 }}>{day.label}</Text>
          </View>)}
        </View>
        <Text style={{ color: c.muted, fontSize: 11 }}>Based on task completion dates recorded on this device. Empty bars mean no completions were recorded.</Text>
      </Card>
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text selectable style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>Quick actions</Text></View>
      <Button title="Create Project" icon={<FolderPlus color={c.primaryText} size={19} />} accessibilityLabel="Create a new project" onPress={() => router.push('/projects/new')} />
      <View style={{ flexDirection: 'row', gap: 9 }}><View style={{ flex: 1 }}><Button title="Add Task" variant="secondary" icon={<ListPlus color={c.primary} size={17} />} onPress={() => quickAdd('task')} /></View><View style={{ flex: 1 }}><Button title="Add Risk" variant="secondary" icon={<AlertTriangle color={c.primary} size={17} />} onPress={() => quickAdd('risk')} /></View></View>
      <View style={{ flexDirection: 'row', gap: 9 }}><View style={{ flex: 1 }}><Button title="Add Milestone" variant="secondary" icon={<CalendarDays color={c.primary} size={17} />} onPress={() => quickAdd('milestone')} /></View><View style={{ flex: 1 }}><Button title="Schedules" variant="secondary" icon={<CalendarDays color={c.primary} size={17} />} onPress={() => router.push('/(tabs)/calendar')} /></View></View>
      <Text style={{ color: c.muted, fontSize: 11 }}>{active[0] ? `New project items will be added to ${active[0].name}.` : 'Create a project before adding project items.'}</Text>
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text selectable style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>Projects at a glance</Text><Link href="/(tabs)/projects" asChild><Pressable accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ color: c.primary, fontWeight: '700' }}>All projects</Text><ArrowRight color={c.primary} size={16} /></Pressable></Link></View>
      {active.length ? active.slice(0, 4).map((project) => {
        const projectTasks = tasks.filter((task) => task.projectId === project.id);
        const done = projectTasks.filter((task) => task.status === 'Done').length;
        const progress = projectTasks.length ? Math.round(done / projectTasks.length * 100) : 0;
        return <Link key={project.id} href={{ pathname: '/projects/[id]', params: { id: project.id } }} asChild><Pressable accessibilityRole="link"><Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><Text selectable style={{ color: c.text, fontWeight: '800', flex: 1 }}>{project.name}</Text><HealthBadge health={project.health} /></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted, fontSize: 11 }}>{project.status} · {projectTasks.length} tasks</Text><Text style={{ color: c.primary, fontWeight: '800', fontSize: 12 }}>{progress}%</Text></View>
          <ProgressBar value={progress} color={c.primary} track={c.tint} />
          <Text style={{ color: c.muted, fontSize: 11 }}>Target date: {formatDate(project.targetDate)}</Text>
        </Card></Pressable></Link>;
      }) : <Card><Text style={{ color: c.text, fontWeight: '700' }}>No active projects</Text><Text style={{ color: c.muted }}>Create a project to start tracking progress and delivery health.</Text></Card>}
    </View>

    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text selectable style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>Needs attention</Text><Link href="/(tabs)/tasks" asChild><Pressable accessibilityRole="button" style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 3 }}><Text style={{ color: c.primary, fontWeight: '700' }}>View tasks</Text><ArrowRight color={c.primary} size={16} /></Pressable></Link></View>
      {loadingDashboard ? <ActivityIndicator color={c.primary} /> : attention.length ? attention.map((task) => <Link key={task.id} href={{ pathname: '/projects/[id]', params: { id: task.projectId } }} asChild><Pressable accessibilityRole="link"><Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flex: 1, gap: 3 }}><Text selectable style={{ color: c.text, fontWeight: '700' }}>{task.title}</Text><Text selectable style={{ color: c.muted, fontSize: 12 }}>{task.projectName} · Due {formatDate(task.dueDate)}</Text></View><Text style={{ color: task.dueDate && isPast(task.dueDate) ? c.danger : c.warning, fontWeight: '800', fontSize: 11 }}>{task.dueDate && isPast(task.dueDate) ? 'OVERDUE' : 'UP NEXT'}</Text></View></Card></Pressable></Link>) : <Card><Text selectable style={{ color: c.text, fontWeight: '700' }}>You’re all caught up</Text><Text selectable style={{ color: c.muted }}>No dated open tasks need attention right now.</Text></Card>}
    </View>

    <View style={{ gap: 10 }}>
      <Text selectable style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>Project health</Text>
      {active.length ? active.slice(0, 3).map((project) => <Card key={project.id}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Text selectable style={{ color: c.text, fontWeight: '700', flex: 1 }}>{project.name}</Text><HealthBadge health={project.health} /></View></Card>) : <Card><Text selectable style={{ color: c.muted }}>Create a project to start tracking delivery health.</Text></Card>}
    </View>
    <Card><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><ShieldAlert color={c.primary} size={20} /><Text selectable style={{ color: c.text, fontWeight: '800' }}>Pocket Project Health Indicator</Text></View><Text selectable style={{ color: c.muted, fontSize: 12, lineHeight: 18 }}>An indicative planning aid based on overdue tasks, delayed milestones, unresolved critical risks and open high-priority issues. Review the underlying project records before making delivery decisions.</Text></Card>
  </ScrollView>;
}
