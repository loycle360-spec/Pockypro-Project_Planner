import { useCallback, useMemo, useRef, useState } from 'react';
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

  const [loadError, setLoadError] = useState(false);
  const activeId = useRef<string | null>(null);
  const latestLoad = useRef(0);

  const load = useCallback(async (scheduleId = activeId.current) => {
    const request = ++latestLoad.current;
    setLoading(true);
    setLoadError(false);
    try {
      const list = await scheduleRepository.list();
      const current = list.find((item) => item.id === scheduleId) ?? list[0] ?? null;
      const currentTasks = current ? await scheduleRepository.listTasks(current.id) : [];
      if (request !== latestLoad.current) return;
      activeId.current = current?.id ?? null;
      setSchedules(list);
      setActive(current);
      setTasks(currentTasks);
    } catch {
      if (request === latestLoad.current) setLoadError(true);
    } finally {
      if (request === latestLoad.current) setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => {
    void load();
    return () => { latestLoad.current += 1; };
  }, [load]));

  const choose = (schedule: Schedule) => {
    setSelected(null);
    void load(schedule.id);
  };
  const importSchedule = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: ['text/xml', 'application/xml', 'application/vnd.ms-project', '*/*'] });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!file) return;
      if (file.name.toLowerCase().endsWith('.mpp')) { Alert.alert('MPP import', 'Native MPP parsing is not available in this offline Expo build yet. Export the plan as Microsoft Project XML and import the XML file here.'); return; }
      const xml = await FileSystem.readAsStringAsync(file.uri);
      const drafts = parseProjectXml(xml);
      if (!drafts.length) throw new Error('No tasks were found in this Project XML file.');
      const schedule = await scheduleRepository.createFromTasks(file.name.replace(/\.xml$/i, ''), file.name, 'xml', drafts);
      setSelected(null);
      await load(schedule.id);
    } catch (error) { Alert.alert('Unable to import schedule', error instanceof Error ? error.message : 'This file could not be read.'); }
  };
  const saveTask = async () => {
    if (!selected) return;
    const request = latestLoad.current;
    try {
      const next = Math.max(0, Math.min(100, Number(progress) || 0));
      await scheduleRepository.updateTask(selected.id, { name: name.trim() || selected.name, progress: next });
      setSelected((current) => current?.id === selected.id ? null : current);
      if (request === latestLoad.current && activeId.current === selected.scheduleId) await load();
    } catch {
      Alert.alert('Unable to save task', 'Try again.');
    }
  };
  const share = async () => {
    if (!active) return;
    try {
      const xml = await scheduleRepository.exportXml(active.id);
      const uri = `${FileSystem.cacheDirectory}${active.fileName.replace(/\.[^.]+$/, '')}-offline.xml`;
      await FileSystem.writeAsStringAsync(uri, xml);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/xml', dialogTitle: 'Share schedule XML' });
      else Alert.alert('Saved offline', uri);
    } catch {
      Alert.alert('Unable to share schedule', 'Try exporting the schedule again.');
    }
  };
  const rows = useMemo<GanttRow[]>(() => { if (!active) return []; const dated = tasks.filter((task) => task.startDate || task.finishDate); const dates = dated.flatMap((task) => [task.startDate, task.finishDate]).filter((value): value is string => Boolean(value)).sort(); return [{ key: `schedule-${active.id}`, wbs: '1', name: active.name, kind: 'summary', start: dates[0] ?? todayKey(), end: dates[dates.length - 1] ?? todayKey(), critical: false, projectId: active.id }, ...tasks.map((task) => ({ key: task.id, wbs: task.wbsId, name: task.name, kind: task.isMilestone ? 'milestone' as const : 'task' as const, start: task.startDate, end: task.finishDate, critical: Boolean(task.finishDate && task.finishDate < todayKey() && task.progress < 100), projectId: active.id }))]; }, [active, tasks]);

  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 12, gap: 12, backgroundColor: c.background, flexGrow: 1 }}>
    <View style={{ gap: 4 }}><Text selectable style={{ color: c.text, fontSize: 24, fontWeight: '800' }}>Offline schedules</Text><Text selectable style={{ color: c.muted }}>Open, edit and share Project XML plans without an account or network connection.</Text></View>
    <Button title="Import Project XML" onPress={() => void importSchedule()} />
    {loading ? <ActivityIndicator color={c.primary} /> : null}
    {loadError ? <Card><Text accessibilityRole="alert" style={{ color: c.danger }}>Unable to load schedules.</Text><Button title="Try again" onPress={() => void load()} /></Card> : null}
    {schedules.length ? <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ gap: 8 }}>{schedules.map((schedule) => <Button key={schedule.id} title={schedule.name} variant={active?.id === schedule.id ? 'primary' : 'secondary'} onPress={() => void choose(schedule)} />)}</ScrollView> : !loading && !loadError ? <Card><Text selectable style={{ color: c.text, fontWeight: '700' }}>No offline schedules yet</Text><Text selectable style={{ color: c.muted }}>Export a Microsoft Project plan as XML, then import it here.</Text></Card> : null}
    {active ? <>
      <Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}><View style={{ flex: 1 }}><Text selectable style={{ color: c.text, fontWeight: '800', fontSize: 18 }}>{active.name}</Text><Text selectable style={{ color: c.muted }}>{active.fileName} · stored on this phone</Text></View><Button title="Share XML" variant="secondary" onPress={() => void share()} /></View></Card>
      {rows.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator><Gantt rows={rows} today={todayKey()} onRowPress={(row) => { const task = tasks.find((item) => item.id === row.key); if (task) { setSelected(task); setName(task.name); setProgress(String(task.progress)); } }} /></ScrollView> : null}
      {selected ? <Card><Text selectable style={{ color: c.text, fontWeight: '800' }}>Edit {selected.taskCode}</Text><Field label="Task name" value={name} onChangeText={setName} /><Field label="Progress (0–100)" value={progress} onChangeText={setProgress} placeholder="0" /><View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Button title="Save task" onPress={() => void saveTask()} /></View><View style={{ flex: 1 }}><Button title="Cancel" variant="secondary" onPress={() => setSelected(null)} /></View></View></Card> : null}
      <View style={{ gap: 8 }}>{tasks.map((task) => <Card key={task.id}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text selectable style={{ color: c.text, fontWeight: '700', flex: 1 }}>{task.taskCode} · {task.name}</Text><Text selectable style={{ color: task.progress >= 100 ? c.success : c.primary, fontWeight: '700' }}>{task.progress}%</Text></View><Text selectable style={{ color: c.muted }}>WBS {task.wbsId} · {formatDate(task.startDate)} to {formatDate(task.finishDate)}{task.notes ? ` · ${task.notes}` : ''}</Text><Button title="Edit task" variant="secondary" onPress={() => { setSelected(task); setName(task.name); setProgress(String(task.progress)); }} /></Card>)}</View>
    </> : null}
  </ScrollView>;
}
