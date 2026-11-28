import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useFocusEffect } from 'expo-router';
import { Gantt } from '@/components/gantt';
import { Button, Card, Field, useTheme } from '@/components/ui';
import { scheduleRepository } from '@/src/db/schedule-repository';
import { parseProjectXml } from '@/src/lib/project-xml';
import { formatDate, todayKey } from '@/src/lib/dates';
import type { Schedule, ScheduleTask } from '@/src/types/schedule';
import type { GanttRow } from '@/src/lib/gantt';

export default function Calendar() {
  const c = useTheme();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [active, setActive] = useState<Schedule | null>(null);
  const [tasks, setTasks] = useState<ScheduleTask[]>([]);
  const [selected, setSelected] = useState<ScheduleTask | null>(null);
  const [name, setName] = useState('');
  const [progress, setProgress] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => { setLoading(true); const list = await scheduleRepository.list(); setSchedules(list); if (active) { const fresh = await scheduleRepository.get(active.id); setActive(fresh); setTasks(fresh ? await scheduleRepository.listTasks(fresh.id) : []); } else if (list[0]) { setActive(list[0]); setTasks(await scheduleRepository.listTasks(list[0].id)); } setLoading(false); }, [active]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const choose = async (schedule: Schedule) => { setActive(schedule); setSelected(null); setTasks(await scheduleRepository.listTasks(schedule.id)); };
  const importSchedule = async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: ['text/xml', 'application/xml', 'application/vnd.ms-project', '*/*'] });
    if (result.canceled) return;
    const file = result.assets[0];
    if (!file) return;
    try {
      if (file.name.toLowerCase().endsWith('.mpp')) { Alert.alert('MPP import', 'Native MPP parsing is not available in this offline Expo build yet. Export the plan as Microsoft Project XML and import the XML file here.'); return; }
      const xml = await FileSystem.readAsStringAsync(file.uri);
      const drafts = parseProjectXml(xml);
      if (!drafts.length) throw new Error('No tasks were found in this Project XML file.');
      const schedule = await scheduleRepository.createFromTasks(file.name.replace(/\.xml$/i, ''), file.name, 'xml', drafts);
      setSchedules(await scheduleRepository.list()); setActive(schedule); setTasks(await scheduleRepository.listTasks(schedule.id));
    } catch (error) { Alert.alert('Unable to import schedule', error instanceof Error ? error.message : 'This file could not be read.'); }
  };
  const saveTask = async () => { if (!selected) return; const next = Math.max(0, Math.min(100, Number(progress) || 0)); await scheduleRepository.updateTask(selected.id, { name: name.trim() || selected.name, progress: next }); setTasks(await scheduleRepository.listTasks(selected.scheduleId)); setSelected(null); };
  const share = async () => { if (!active) return; const xml = await scheduleRepository.exportXml(active.id); const uri = `${FileSystem.cacheDirectory}${active.fileName.replace(/\.[^.]+$/, '')}-offline.xml`; await FileSystem.writeAsStringAsync(uri, xml); if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/xml', dialogTitle: 'Share schedule XML' }); else Alert.alert('Saved offline', uri); };
  const rows = useMemo<GanttRow[]>(() => { if (!active) return []; const dated = tasks.filter((task) => task.startDate || task.finishDate); const dates = dated.flatMap((task) => [task.startDate, task.finishDate]).filter((value): value is string => Boolean(value)).sort(); return [{ key: `schedule-${active.id}`, wbs: '1', name: active.name, kind: 'summary', start: dates[0] ?? todayKey(), end: dates[dates.length - 1] ?? todayKey(), critical: false, projectId: active.id }, ...tasks.map((task) => ({ key: task.id, wbs: task.wbsId, name: task.name, kind: task.isMilestone ? 'milestone' as const : 'task' as const, start: task.startDate, end: task.finishDate, critical: Boolean(task.finishDate && task.finishDate < todayKey() && task.progress < 100), projectId: active.id }))]; }, [active, tasks]);

  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 12, gap: 12, backgroundColor: c.background, flexGrow: 1 }}>
    <View style={{ gap: 4 }}><Text selectable style={{ color: c.text, fontSize: 24, fontWeight: '800' }}>Offline schedules</Text><Text selectable style={{ color: c.muted }}>Open, edit and share Project XML plans without an account or network connection.</Text></View>
    <Button title="Import Project XML" onPress={() => void importSchedule()} />
    {loading ? <ActivityIndicator color={c.primary} /> : null}
    {schedules.length ? <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ gap: 8 }}>{schedules.map((schedule) => <Button key={schedule.id} title={schedule.name} variant={active?.id === schedule.id ? 'primary' : 'secondary'} onPress={() => void choose(schedule)} />)}</ScrollView> : <Card><Text selectable style={{ color: c.text, fontWeight: '700' }}>No offline schedules yet</Text><Text selectable style={{ color: c.muted }}>Export a Microsoft Project plan as XML, then import it here.</Text></Card>}
    {active ? <>
      <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><View style={{ flex: 1 }}><Text selectable style={{ color: c.text, fontWeight: '800', fontSize: 18 }}>{active.name}</Text><Text selectable style={{ color: c.muted }}>{active.fileName} · stored on this phone</Text></View><Button title="Share XML" variant="secondary" onPress={() => void share()} /></View></Card>
      {rows.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator><Gantt rows={rows} today={todayKey()} onRowPress={(row) => { const task = tasks.find((item) => item.id === row.key); if (task) { setSelected(task); setName(task.name); setProgress(String(task.progress)); } }} /></ScrollView> : null}
      {selected ? <Card><Text selectable style={{ color: c.text, fontWeight: '800' }}>Edit {selected.taskCode}</Text><Field label="Task name" value={name} onChangeText={setName} /><Field label="Progress (0–100)" value={progress} onChangeText={setProgress} placeholder="0" /><View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Button title="Save task" onPress={() => void saveTask()} /></View><View style={{ flex: 1 }}><Button title="Cancel" variant="secondary" onPress={() => setSelected(null)} /></View></View></Card> : null}
      <View style={{ gap: 8 }}>{tasks.map((task) => <Card key={task.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text selectable style={{ color: c.text, fontWeight: '700', flex: 1 }}>{task.taskCode} · {task.name}</Text><Text selectable style={{ color: task.progress >= 100 ? c.success : c.primary, fontWeight: '700' }}>{task.progress}%</Text></View><Text selectable style={{ color: c.muted }}>WBS {task.wbsId} · {formatDate(task.startDate)} to {formatDate(task.finishDate)}{task.notes ? ` · ${task.notes}` : ''}</Text><Button title="Edit task" variant="secondary" onPress={() => { setSelected(task); setName(task.name); setProgress(String(task.progress)); }} /></Card>)}</View>
    </> : null}
  </ScrollView>;
}
