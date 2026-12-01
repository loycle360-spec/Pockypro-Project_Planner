import { useCallback } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Button, Card, useTheme } from '@/components/ui';
import { dashboardRepository } from '@/src/db/dashboard-repository';
import { reportRepository } from '@/src/db/report-repository';
import { projectRepository } from '@/src/db/project-repository';
import { formatDate } from '@/src/lib/dates';
import { useFocusedLoad } from '@/src/hooks/use-focused-load';

export default function ProjectReports() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const read = useCallback(async () => {
    const project = id ? await projectRepository.get(id) : null;
    if (!project) return null;
    const [summary, points] = await Promise.all([
      dashboardRepository.projectResourceSummary(project.id),
      reportRepository.projectSCurve(project.id),
    ]);
    return { project, summary, points };
  }, [id]);
  const { state, reload } = useFocusedLoad(read);

  if (state.status !== 'ready' || !state.data) {
    return <View style={{ flex: 1, justifyContent: 'center', gap: 12, padding: 16, backgroundColor: c.background }}>
      <Stack.Screen options={{ title: 'Reports' }} />
      {state.status === 'loading' ? <ActivityIndicator color={c.primary} /> : <>
        <Text accessibilityRole="alert" style={{ color: c.text, textAlign: 'center' }}>
          {state.status === 'error' ? 'Unable to load this report.' : 'This project could not be found.'}
        </Text>
        {state.status === 'error' ? <Button title="Try again" onPress={() => void reload()} /> : null}
      </>}
    </View>;
  }

  const { project, summary, points } = state.data;
  const max = points.reduce((highest, point) => Math.max(highest, point.planned, point.actual), 1);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 12, backgroundColor: c.background }}>
      <Stack.Screen options={{ title: 'Reports' }} />
      <View>
        <Text selectable style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>{project.name} reports</Text>
        <Text selectable style={{ color: c.muted }}>Offline planning report based on task dates, effort, completion, and loaded resources.</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Metric label="Planned hours" value={summary.plannedHours.toFixed(1)} planned />
        <Metric label="Planned cost" value={summary.plannedCost.toFixed(2)} planned />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Metric label="Loaded hours" value={summary.allocatedHours.toFixed(1)} />
        <Metric label="Loaded cost" value={summary.allocatedCost.toFixed(2)} />
      </View>
      <Card>
        <Text selectable style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>S-curve: planned vs actual effort</Text>
        <Text selectable style={{ color: c.muted }}>Cumulative planned effort is compared with completed-task effort by date.</Text>
        <View style={{ gap: 10, marginTop: 8 }}>
          {points.map(({ date, planned, actual }) => (
            <View key={date} style={{ gap: 4 }}>
              <Text selectable style={{ color: c.muted, fontSize: 12 }}>
                {formatDate(date)} · planned {planned.toFixed(1)}h · actual {actual.toFixed(1)}h
              </Text>
              <EffortBar height={10} progress={planned / max} color={c.primary} track={c.header} />
              <EffortBar height={6} progress={actual / max} color={c.success} track={c.header} />
            </View>
          ))}
        </View>
        <Text selectable style={{ color: c.muted, fontSize: 12 }}>Green: planned effort. Dark green: completed effort. Values remain on this device.</Text>
      </Card>
    </ScrollView>
  );
}

function Metric({ label, value, planned = false }: { label: string; value: string; planned?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Card>
        <Text style={{ color: c.muted, fontSize: 12 }}>{label.toUpperCase()}</Text>
        <Text selectable style={{ color: planned ? c.primary : c.text, fontSize: 24, fontWeight: '800' }}>{value}</Text>
      </Card>
    </View>
  );
}

function EffortBar({ height, progress, color, track }: { height: number; progress: number; color: string; track: string }) {
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height / 2, overflow: 'hidden' }}>
      <View style={{ height, width: `${Math.round(progress * 100)}%`, backgroundColor: color }} />
    </View>
  );
}
