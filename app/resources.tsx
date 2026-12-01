import { useCallback, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { FolderKanban, Plus, ShieldAlert } from 'lucide-react-native';
import { Button, Card, Field, useTheme } from '@/components/ui';
import { planningRepository } from '@/src/db/planning-repository';
import type { ResourceCapacitySummary, ResourceProfile } from '@/src/types/project';

export default function Resources() {
  const c = useTheme();
  const [profiles, setProfiles] = useState<ResourceProfile[]>([]);
  const [summary, setSummary] = useState<ResourceCapacitySummary[]>([]);
  const [name, setName] = useState('');
  const [hours, setHours] = useState('40');
  const [days, setDays] = useState('5');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextProfiles, nextSummary] = await Promise.all([
        planningRepository.resources(),
        planningRepository.capacitySummary(),
      ]);
      setProfiles(nextProfiles);
      setSummary(nextSummary);
    } catch {
      Alert.alert('Resource planning unavailable', 'Could not read local resource capacity records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const save = async () => {
    try {
      await planningRepository.saveResource(name, Number(hours), Number(days));
      setName('');
      await load();
    } catch (error) {
      Alert.alert('Resource not saved', error instanceof Error ? error.message : 'Check the capacity details.');
    }
  };

  const toggle = async (profile: ResourceProfile) => {
    try {
      await planningRepository.setResourceActive(profile.resourceName, !profile.active);
      await load();
    } catch {
      Alert.alert('Update failed', 'Please try again.');
    }
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 16, gap: 14, backgroundColor: c.background, flexGrow: 1, paddingBottom: 30 }}
    >
      <View style={{ gap: 4 }}>
        <Text style={{ color: c.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>RESOURCE MANAGEMENT</Text>
        <Text style={{ color: c.text, fontSize: 28, fontWeight: '800' }}>Capacity planning</Text>
        <Text style={{ color: c.muted }}>
          Set each resource&apos;s normal weekly availability and compare it with task allocations scheduled for the next seven days.
        </Text>
      </View>

      <Card>
        <Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Add or update a resource</Text>
        <Field label="Resource name" value={name} onChangeText={setName} placeholder="Person or team name (must match task allocations)" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Field label="Weekly capacity (hours)" value={hours} onChangeText={setHours} /></View>
          <View style={{ flex: 1 }}><Field label="Working days / week" value={days} onChangeText={setDays} /></View>
        </View>
        <Button
          title="Save resource capacity"
          icon={<Plus color={c.primaryText} size={17} />}
          onPress={() => void save()}
          disabled={!name.trim()}
        />
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <FolderKanban color={c.primary} size={19} />
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '800' }}>Next seven days</Text>
        </View>
        {loading ? <Text style={{ color: c.muted }}>Loading capacity…</Text> : summary.length ? summary.map((item) => (
          <View key={item.resourceName} style={{ gap: 5, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: c.border }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ color: c.text, fontWeight: '700', flex: 1 }}>{item.resourceName}</Text>
              <Text style={{ color: item.overAllocated ? c.danger : c.primary, fontWeight: '800' }}>{Math.round(item.utilisationPercent)}%</Text>
            </View>
            <View style={{ height: 9, borderRadius: 20, backgroundColor: c.tint, overflow: 'hidden' }}>
              <View style={{ height: '100%', width: `${Math.min(100, item.utilisationPercent)}%`, backgroundColor: item.overAllocated ? c.danger : c.success }} />
            </View>
            <Text style={{ color: c.muted, fontSize: 11 }}>
              {item.allocatedHours.toFixed(1)} allocated / {item.weeklyCapacityHours.toFixed(1)} capacity hours · {item.taskCount} open tasks
            </Text>
            {item.overAllocated ? <Text style={{ color: c.danger, fontSize: 11 }}>Over capacity by {(item.allocatedHours - item.weeklyCapacityHours).toFixed(1)} hours</Text> : null}
          </View>
        )) : <Text style={{ color: c.muted }}>No active resource profiles. Add a resource above. The name must match the resource name used on task allocations.</Text>}
      </Card>

      <Card>
        <Text style={{ color: c.text, fontWeight: '800' }}>Resource profiles</Text>
        {profiles.length ? profiles.map((profile) => (
          <View key={profile.resourceName} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 7 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: '700' }}>{profile.resourceName}</Text>
              <Text style={{ color: c.muted, fontSize: 11 }}>
                {profile.weeklyCapacityHours} h/week · {profile.workingDaysPerWeek} working days · {profile.active ? 'Active' : 'Inactive'}
              </Text>
            </View>
            <Button title={profile.active ? 'Deactivate' : 'Activate'} compact variant="secondary" onPress={() => void toggle(profile)} />
          </View>
        )) : <Text style={{ color: c.muted }}>No resource profiles saved yet.</Text>}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <ShieldAlert color={c.warning} size={18} />
          <Text style={{ color: c.text, fontWeight: '800' }}>Capacity assumptions</Text>
        </View>
        <Text style={{ color: c.muted, fontSize: 12, lineHeight: 18 }}>
          The seven-day view uses task planned start/finish dates and the full recorded resource hours for matching tasks. It is a planning warning, not a timesheet or a day-by-day schedule. Public holidays, leave, part-time patterns, and time-phased allocation splits are not modelled yet. Resource names must match exactly.
        </Text>
      </Card>
    </ScrollView>
  );
}
