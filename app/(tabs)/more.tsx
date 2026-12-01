import { Pressable, ScrollView, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { Link } from 'expo-router';
import { FolderKanban, CalendarDays, ArrowRight, ShieldAlert } from 'lucide-react-native';
import { Card, useTheme } from '@/components/ui';

function MoreLink({ href, title, description, icon }: { href: '/statistics' | '/sprints' | '/more/about' | '/resources'; title: string; description: string; icon: ReactNode }) {
  const c = useTheme();
  return <Link href={href} asChild><Pressable accessibilityRole="link" style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}><Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}>{icon}</View><View style={{ flex: 1, gap: 3 }}><Text selectable style={{ color: c.text, fontWeight: '800', fontSize: 16 }}>{title}</Text><Text selectable style={{ color: c.muted, fontSize: 12 }}>{description}</Text></View><ArrowRight color={c.muted} size={18} /></View></Card></Pressable></Link>;
}
export default function More() {
  const c = useTheme();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator contentContainerStyle={{ padding: 16, gap: 12, backgroundColor: c.background, flexGrow: 1 }}>
    <Text selectable style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>More tools</Text>
    <MoreLink href="/statistics" title="Statistics & reports" description="Project performance, task delivery and recorded resource allocations." icon={<FolderKanban color={c.primary} size={20} />} />
    <MoreLink href="/resources" title="Resource capacity" description="Set weekly availability and review workload warnings." icon={<FolderKanban color={c.primary} size={20} />} />
    <MoreLink href="/sprints" title="Sprint management" description="Create iterations, set sprint goals and manage task backlogs." icon={<CalendarDays color={c.primary} size={20} />} />
    <MoreLink href="/more/about" title="About ORIGENTEK" description="Pocket Project version 1.0.0 (build 1)." icon={<ShieldAlert color={c.primary} size={20} />} />
    <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ShieldAlert color={c.primary} size={18} /><Text style={{ color: c.text, fontWeight: '800' }}>Settings</Text></View><Text selectable style={{ color: c.muted, fontSize: 12 }}>Notifications, export and backup controls remain local to this device.</Text></Card>
  </ScrollView>;
}
