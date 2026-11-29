import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Card, useTheme } from '@/components/ui';
import { dashboardRepository, type ProjectResourceSummary } from '@/src/db/dashboard-repository';
import { reportRepository, type SCurvePoint } from '@/src/db/report-repository';
import { projectRepository } from '@/src/db/project-repository';
import { formatDate } from '@/src/lib/dates';
import type { Project } from '@/src/types/project';

export default function ProjectReports() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [summary, setSummary] = useState<ProjectResourceSummary | null>(null);
  const [points, setPoints] = useState<SCurvePoint[]>([]);
  useEffect(() => { if (!id) return; void Promise.all([projectRepository.get(id), dashboardRepository.projectResourceSummary(id), reportRepository.projectSCurve(id)]).then(([nextProject, nextSummary, nextPoints]) => { setProject(nextProject); setSummary(nextSummary); setPoints(nextPoints); }); }, [id]);
  if (!project || !summary) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.background }}><ActivityIndicator color={c.primary} /></View>;
  const max = Math.max(1, ...points.flatMap((point) => [point.planned, point.actual]));
  return <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 12, backgroundColor: c.background }}><Stack.Screen options={{ title: 'Reports' }} /><View><Text selectable style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>{project.name} reports</Text><Text selectable style={{ color: c.muted }}>Offline planning report based on task dates, effort, completion, and loaded resources.</Text></View><View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Card><Text style={{ color: c.muted, fontSize: 12 }}>PLANNED HOURS</Text><Text selectable style={{ color: c.primary, fontSize: 24, fontWeight: '800' }}>{summary.plannedHours.toFixed(1)}</Text></Card></View><View style={{ flex: 1 }}><Card><Text style={{ color: c.muted, fontSize: 12 }}>PLANNED COST</Text><Text selectable style={{ color: c.primary, fontSize: 24, fontWeight: '800' }}>{summary.plannedCost.toFixed(2)}</Text></Card></View></View><View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Card><Text style={{ color: c.muted, fontSize: 12 }}>LOADED HOURS</Text><Text selectable style={{ color: c.text, fontSize: 24, fontWeight: '800' }}>{summary.allocatedHours.toFixed(1)}</Text></Card></View><View style={{ flex: 1 }}><Card><Text style={{ color: c.muted, fontSize: 12 }}>LOADED COST</Text><Text selectable style={{ color: c.text, fontSize: 24, fontWeight: '800' }}>{summary.allocatedCost.toFixed(2)}</Text></Card></View></View><Card><Text selectable style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>S-curve: planned vs actual effort</Text><Text selectable style={{ color: c.muted }}>Cumulative planned effort is compared with completed-task effort by date.</Text><View style={{ gap: 10, marginTop: 8 }}>{points.map((point) => <View key={point.date} style={{ gap: 4 }}><Text selectable style={{ color: c.muted, fontSize: 12 }}>{formatDate(point.date)} · planned {point.planned.toFixed(1)}h · actual {point.actual.toFixed(1)}h</Text><View style={{ height: 10, backgroundColor: c.header, borderRadius: 5, overflow: 'hidden' }}><View style={{ height: 10, width: `${Math.round((point.planned / max) * 100)}%`, backgroundColor: c.primary }} /></View><View style={{ height: 6, backgroundColor: c.header, borderRadius: 3, overflow: 'hidden' }}><View style={{ height: 6, width: `${Math.round((point.actual / max) * 100)}%`, backgroundColor: c.success }} /></View></View>)}</View><Text selectable style={{ color: c.muted, fontSize: 12 }}>Green: planned effort. Dark green: completed effort. Values remain on this device.</Text></Card></ScrollView>;
}
