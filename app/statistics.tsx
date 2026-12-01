import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowRight, CalendarDays, Clock3, FolderKanban, ListPlus } from 'lucide-react-native';
import { Button, Card, useTheme } from '@/components/ui';
import { analyticsRepository, type AnalyticsOverview, type DeliveryTrend, type ProjectStatusCount, type ResourceAllocation } from '@/src/db/analytics-repository';
import { activityRepository } from '@/src/db/activity-repository';
import type { ActivityEntry } from '@/src/types/project';
import { sprintRepository } from '@/src/db/sprint-repository';
import { planningRepository } from '@/src/db/planning-repository';
import type { ResourceCapacitySummary, SprintSnapshot } from '@/src/types/project';
import { formatDate } from '@/src/lib/dates';
import type { Sprint } from '@/src/types/project';

function Stat({ label, value, note }: { label: string; value: string | number; note: string }) {
  const c = useTheme();
  return <View style={{ flex: 1, minWidth: 135, backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 }}>
    <Text style={{ color: c.muted, fontSize: 11, fontWeight: '700' }}>{label.toUpperCase()}</Text>
    <Text selectable style={{ color: c.text, fontSize: 27, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value}</Text>
    <Text style={{ color: c.muted, fontSize: 11 }}>{note}</Text>
  </View>;
}
const money = (value: number) => new Intl.NumberFormat(undefined, { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(value);

export default function Statistics() {
  const c = useTheme();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [statuses, setStatuses] = useState<ProjectStatusCount[]>([]);
  const [resources, setResources] = useState<ResourceAllocation[]>([]);
  const [capacity, setCapacity] = useState<ResourceCapacitySummary[]>([]);
  const [histories, setHistories] = useState<Record<string, SprintSnapshot[]>>({});
  const [trend, setTrend] = useState<DeliveryTrend | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [sprintProgress, setSprintProgress] = useState<Record<string, { total: number; completed: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [summary, statusRows, resourceRows, sprintRows, deliveryTrend, activityRows, capacityRows] = await Promise.all([analyticsRepository.overview(), analyticsRepository.projectStatuses(), analyticsRepository.resourceAllocations(), sprintRepository.list(), analyticsRepository.deliveryTrend(), activityRepository.list(undefined, 8), planningRepository.capacitySummary()]);
      const progress = await Promise.all(sprintRows.map(async (sprint) => [sprint.id, await sprintRepository.summary(sprint.id)] as const));
      const historyRows = await Promise.all(sprintRows.map(async (sprint) => [sprint.id, await planningRepository.sprintHistory(sprint.id)] as const));
      setOverview(summary); setStatuses(statusRows); setResources(resourceRows); setSprints(sprintRows); setTrend(deliveryTrend); setActivity(activityRows); setCapacity(capacityRows); setHistories(Object.fromEntries(historyRows));
      setSprintProgress(Object.fromEntries(progress.map(([id, value]) => [id, { total: value.total, completed: value.completed }])));
    } catch { setError('Statistics could not be loaded. Your local project records have not been changed.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const maxStatus = Math.max(1, ...statuses.map((item) => item.count));
  const maxResource = Math.max(1, ...resources.map((item) => item.allocatedHours));
  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 16, gap: 16, backgroundColor: c.background, flexGrow: 1, paddingBottom: 28 }}>
    <View style={{ gap: 5 }}><Text style={{ color: c.primary, fontWeight: '800', letterSpacing: 1, fontSize: 11 }}>POCKET PROJECT ANALYTICS</Text><Text selectable style={{ color: c.text, fontSize: 28, fontWeight: '800' }}>Statistics & reports</Text><Text selectable style={{ color: c.muted }}>Performance indicators calculated from records stored on this device.</Text></View>
    {loading ? <ActivityIndicator color={c.primary} /> : null}
    {error ? <Card><Text style={{ color: c.danger }}>{error}</Text><Button title="Try again" variant="secondary" onPress={() => void load()} /></Card> : null}
    {overview ? <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat label="Total projects" value={overview.totalProjects} note="Non-archived projects" />
        <Stat label="Active projects" value={overview.activeProjects} note="Not completed or cancelled" />
        <Stat label="Completed projects" value={overview.completedProjects} note="Marked completed" />
        <Stat label="Overdue tasks" value={overview.overdueTasks} note="Open tasks past due date" />
      </View>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><FolderKanban color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Task delivery</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Completed</Text><Text style={{ color: c.text, fontWeight: '800' }}>{overview.completedTasks} / {overview.totalTasks}</Text></View>
        <View style={{ height: 12, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}><View style={{ height: '100%', width: `${overview.totalTasks ? overview.completedTasks / overview.totalTasks * 100 : 0}%`, backgroundColor: c.success, borderRadius: 20 }} /></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted, fontSize: 12 }}>{overview.openTasks} tasks remain open</Text><Text style={{ color: c.primary, fontWeight: '800' }}>{overview.totalTasks ? Math.round(overview.completedTasks / overview.totalTasks * 100) : 0}%</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Upcoming milestones</Text><Text style={{ color: c.text, fontWeight: '800' }}>{overview.upcomingMilestones}</Text></View>
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><FolderKanban color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Project status distribution</Text></View>
        {statuses.length ? statuses.map((item) => <View key={item.status} style={{ gap: 5 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.text, fontSize: 12 }}>{item.status}</Text><Text style={{ color: c.text, fontWeight: '800', fontSize: 12 }}>{item.count}</Text></View><View style={{ height: 8, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}><View style={{ height: '100%', width: `${item.count / maxStatus * 100}%`, backgroundColor: item.status === 'Completed' ? c.success : item.status === 'At Risk' ? c.warning : c.primary, borderRadius: 20 }} /></View></View>) : <Text style={{ color: c.muted }}>No projects to report yet.</Text>}
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ListPlus color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Capacity & workload</Text></View>
        {capacity.length ? capacity.map((item) => <View key={item.resourceName} style={{ gap: 4 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.text, fontWeight: '700', fontSize: 12 }}>{item.resourceName}</Text><Text style={{ color: item.overAllocated ? c.danger : c.primary, fontWeight: '800', fontSize: 12 }}>{Math.round(item.utilisationPercent)}%</Text></View><View style={{ height: 8, backgroundColor: c.tint, borderRadius: 20, overflow: 'hidden' }}><View style={{ height: '100%', width: `${Math.min(100,item.utilisationPercent)}%`, backgroundColor: item.overAllocated ? c.danger : c.success }} /></View><Text style={{ color: c.muted, fontSize: 11 }}>{item.allocatedHours.toFixed(1)} / {item.weeklyCapacityHours.toFixed(1)} h weekly · {item.taskCount} open tasks{item.overAllocated ? ' · OVER CAPACITY' : ''}</Text></View>) : <Text style={{ color: c.muted, fontSize: 12 }}>Add resource profiles in More → Resource capacity to enable workload comparisons.</Text>}
        <Text style={{ color: c.muted, fontSize: 11 }}>Seven-day planning estimate based on task dates and recorded allocations, not a timesheet.</Text>
      </Card>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Clock3 color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Recorded resource allocation</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Planned task hours</Text><Text style={{ color: c.text, fontWeight: '800' }}>{overview.plannedHours.toFixed(1)} h</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Allocated resource hours</Text><Text style={{ color: c.text, fontWeight: '800' }}>{overview.allocatedHours.toFixed(1)} h</Text></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Recorded allocation cost</Text><Text style={{ color: c.text, fontWeight: '800' }}>{money(overview.allocatedCost)}</Text></View>
        <Text style={{ color: c.muted, fontSize: 11 }}>These are recorded allocations, not capacity or utilisation percentages; individual availability is not yet captured.</Text>
        {resources.length ? resources.slice(0, 6).map((resource) => <View key={resource.resourceName} style={{ gap: 4 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.text, fontSize: 12 }}>{resource.resourceName}</Text><Text style={{ color: c.text, fontSize: 12, fontWeight: '700' }}>{resource.allocatedHours.toFixed(1)} h</Text></View><View style={{ height: 7, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}><View style={{ height: '100%', width: `${resource.allocatedHours / maxResource * 100}%`, backgroundColor: c.success, borderRadius: 20 }} /></View></View>) : <Text style={{ color: c.muted }}>No task resource allocations have been recorded yet.</Text>}
      </Card>
    </> : null}
    {trend ? <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Clock3 color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Delivery trend</Text></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Tasks completed in last 14 days</Text><Text style={{ color: c.text, fontWeight: '800' }}>{trend.completedLast14Days}</Text></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: c.muted }}>Remaining open tasks</Text><Text style={{ color: c.text, fontWeight: '800' }}>{trend.remainingTasks}</Text></View>
      <Text style={{ color: c.primary, fontWeight: '800', fontSize: 18 }}>{trend.estimatedDaysRemaining === null ? 'Not enough completion history' : `About ${trend.estimatedDaysRemaining} days at the recent pace`}</Text>
      <Text style={{ color: c.muted, fontSize: 11, lineHeight: 16 }}>A simple historical run-rate indicator using task completions recorded in the last 14 days. It is not a committed finish-date forecast and does not account for task complexity, dependencies, holidays or future scope changes.</Text>
    </Card> : null}
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><CalendarDays color={c.primary} size={19} /><Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Sprint overview</Text></View>
      {sprints.length ? sprints.slice(0, 5).map((sprint) => { const progress = sprintProgress[sprint.id] ?? { total: 0, completed: 0 }; const pct = progress.total ? Math.round(progress.completed / progress.total * 100) : 0; return <View key={sprint.id} style={{ gap: 5 }}><Text style={{ color: c.text, fontWeight: '700' }}>{sprint.name}</Text><Text style={{ color: c.muted, fontSize: 11 }}>{sprint.status} · {formatDate(sprint.startDate)} – {formatDate(sprint.endDate)}</Text><View style={{ height: 7, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}><View style={{ height: '100%', width: `${pct}%`, backgroundColor: c.primary }} /></View><Text style={{ color: c.muted, fontSize: 11 }}>{progress.completed}/{progress.total} tasks complete</Text>{(histories[sprint.id] ?? []).length > 1 ? <Text style={{ color: c.primary, fontSize: 11 }}>Progress snapshots recorded: {(histories[sprint.id] ?? []).length} days</Text> : <Text style={{ color: c.muted, fontSize: 10 }}>Daily history begins as sprint details are viewed on each day.</Text>}</View>; }) : <Text style={{ color: c.muted }}>No sprints created yet.</Text>}
      <Button title="Manage sprints" variant="secondary" onPress={() => router.push("/sprints")} icon={<ArrowRight color={c.primary} size={17} />} />
    </Card>
    <Card>
      <Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Recent project activity</Text>
      {activity.length ? activity.map((entry) => <View key={entry.id} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: c.border, gap: 3 }}><Text style={{ color: c.text, fontSize: 12, fontWeight: '600' }}>{entry.summary}</Text><Text style={{ color: c.muted, fontSize: 10 }}>{entry.entityType} · {entry.occurredAt.replace('T', ' ').slice(0, 16)}</Text></View>) : <Text style={{ color: c.muted, fontSize: 12 }}>New task, milestone, risk, issue and resource events will appear here as activity is recorded.</Text>}
    </Card>
    <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ListPlus color={c.primary} size={19} /><Text style={{ color: c.text, fontWeight: '800' }}>Resource planning</Text></View><Text style={{ color: c.muted, fontSize: 12, lineHeight: 18 }}>Workload reporting uses existing named task allocations. Capacity forecasting will become available when working calendars and individual availability are captured.</Text></Card>
  </ScrollView>;
}
