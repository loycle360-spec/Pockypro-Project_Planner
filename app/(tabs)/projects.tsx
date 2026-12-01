import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import { Plus, Search } from 'lucide-react-native';
import { Button, Card, HealthBadge, useTheme } from '@/components/ui';
import { useProjectStore } from '@/src/stores/project-store';
import { formatDate } from '@/src/lib/dates';

export default function Projects() {
  const { projects, load, loading, error } = useProjectStore();
  const [search, setSearch] = useState('');
  const c = useTheme();
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return !term ? projects : projects.filter((project) => project.name.toLowerCase().includes(term) || project.description.toLowerCase().includes(term));
  }, [projects, search]);

  return <FlatList
    data={visible}
    keyExtractor={(project) => project.id}
    contentInsetAdjustmentBehavior="automatic"
    keyboardShouldPersistTaps="handled"
    style={{ backgroundColor: c.background }}
    contentContainerStyle={{ padding: 16 }}
    ListHeaderComponentStyle={{ marginBottom: 12 }}
    ItemSeparatorComponent={ProjectSeparator}
    ListHeaderComponent={<View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', borderWidth: 1, borderColor: c.border, borderRadius: 2, paddingHorizontal: 12, backgroundColor: c.surface }}>
        <Search color={c.muted} size={18} />
        <TextInput accessibilityLabel="Search projects" value={search} onChangeText={setSearch} placeholder="Search projects" placeholderTextColor={c.muted} style={{ flex: 1, paddingVertical: 12, color: c.text }} />
      </View>
      <Button title="Create Project" icon={<Plus color={c.primaryText} size={20} />} accessibilityLabel="Create project" onPress={() => router.push('/projects/new')} />
      {loading ? <ActivityIndicator color={c.primary} /> : null}
      {error ? <Text selectable style={{ color: c.danger }}>{error}</Text> : null}
    </View>}
    ListEmptyComponent={!loading && !error ? <Card>
      <Text selectable style={{ color: c.text, fontSize: 18, fontWeight: '800' }}>{search.trim() ? 'No matching projects' : 'No projects yet'}</Text>
      <Text selectable style={{ color: c.muted }}>{search.trim() ? 'Try a different search term.' : 'Start organising your work by creating your first project.'}</Text>
      {!search.trim() ? <Button title="Create Your First Project" variant="secondary" onPress={() => router.push('/projects/new')} /> : null}
    </Card> : undefined}
    renderItem={({ item: project }) => <Link href={{ pathname: '/projects/[id]', params: { id: project.id } }} asChild>
      <Pressable accessibilityRole="link"><Card><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Text selectable style={{ color: c.text, fontSize: 17, fontWeight: '800', flex: 1 }}>{project.name}</Text><HealthBadge health={project.health} /></View><Text selectable numberOfLines={2} style={{ color: c.muted }}>{project.description || 'No description added yet.'}</Text><Text selectable style={{ color: c.muted, fontSize: 13 }}>{project.status} · Target {formatDate(project.targetDate)}</Text></Card></Pressable>
    </Link>}
  />;
}

function ProjectSeparator() { return <View style={{ height: 12 }} />; }
