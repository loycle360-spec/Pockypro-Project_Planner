import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Button, Field, Segmented, useTheme } from '@/components/ui';
import { projectRepository } from '@/src/db/project-repository';
import { useFocusedLoad } from '@/src/hooks/use-focused-load';
import { validateProject } from '@/src/lib/validation';
import { methodologies, projectPriorities, projectStatuses } from '@/src/lib/options';
import type { ProjectDraft } from '@/src/types/project';

export default function EditProject() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const read = useCallback(() => id ? projectRepository.get(id) : Promise.resolve(null), [id]);
  const { state, reload } = useFocusedLoad(read);

  if (state.status === 'ready' && state.data) {
    return <ProjectForm key={state.data.id} id={state.data.id} initialDraft={state.data} />;
  }

  return <View style={{ flex: 1, justifyContent: 'center', padding: 16, gap: 12, backgroundColor: c.background }}>
    <Stack.Screen options={{ title: 'Edit project' }} />
    {state.status === 'loading' ? <ActivityIndicator color={c.primary} /> : <>
      <Text accessibilityRole="alert" style={{ color: c.text, textAlign: 'center' }}>
        {state.status === 'error' ? 'Unable to load this project.' : 'This project could not be found.'}
      </Text>
      {state.status === 'error' ? <Button title="Try again" onPress={() => void reload()} /> : null}
    </>}
  </View>;
}

function ProjectForm({ id, initialDraft }: { id: string; initialDraft: ProjectDraft }) {
  const c = useTheme();
  const [draft, setDraft] = useState(initialDraft);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof ProjectDraft) => (value: string) => setDraft((old) => ({ ...old, [key]: value }));

  const save = async () => {
    if (saving) return;
    const error = validateProject(draft);
    if (error) return Alert.alert('Check your project', error);
    setSaving(true);
    try { await projectRepository.update(id, draft); router.back(); }
    catch { Alert.alert('Unable to save', 'Unable to save these changes. Your existing data has not been changed.'); }
    finally { setSaving(false); }
  };

  return <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 16, backgroundColor: c.background }}>
    <Stack.Screen options={{ title: 'Edit project' }} />
    <Field label="Project name" value={draft.name} onChangeText={set('name')} />
    <Field label="Description" value={draft.description} onChangeText={set('description')} multiline />
    <Field label="Purpose" value={draft.purpose} onChangeText={set('purpose')} multiline />
    <Field label="Objectives" value={draft.objectives} onChangeText={set('objectives')} multiline />
    <Field label="Sponsor" value={draft.sponsor} onChangeText={set('sponsor')} />
    <Field label="Project manager" value={draft.projectManager} onChangeText={set('projectManager')} />
    <Segmented label="Status" options={projectStatuses} value={draft.status} onChange={(status) => setDraft((old) => ({ ...old, status }))} />
    <Segmented label="Priority" options={projectPriorities} value={draft.priority} onChange={(priority) => setDraft((old) => ({ ...old, priority }))} />
    <Segmented label="Methodology" options={methodologies} value={draft.methodology} onChange={(methodology) => setDraft((old) => ({ ...old, methodology }))} />
    <Button title={saving ? 'Saving…' : 'Save changes'} disabled={saving} onPress={() => void save()} />
    <Text selectable style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>Changes are saved to this device only.</Text>
  </ScrollView>;
}
