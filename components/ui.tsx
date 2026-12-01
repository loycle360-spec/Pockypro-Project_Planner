import { ReactNode, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View, useColorScheme } from 'react-native';
import { palette, tokens } from '@/src/lib/design';

export function useTheme() { return palette[useColorScheme() === 'dark' ? 'dark' : 'light']; }

export function Card({ children }: { children: ReactNode }) { const c = useTheme(); return <View style={{ backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: tokens.radius.lg, padding: tokens.space.md, gap: tokens.space.sm }}>{children}</View>; }

// Grey column-header strip, as used above every MS Project table.
export function TableHeader({ columns }: { columns: { label: string; width?: number; flex?: number }[] }) { const c = useTheme(); return <View style={{ flexDirection: 'row', backgroundColor: c.header, borderWidth: 1, borderColor: c.border }}>{columns.map((col, i) => <View key={col.label} style={{ width: col.width, flex: col.flex, paddingVertical: 6, paddingHorizontal: 8, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.border }}><Text style={{ color: c.text, fontWeight: '700', fontSize: tokens.font.small }}>{col.label}</Text></View>)}</View>; }

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';
export function Button({ title, onPress, variant = 'primary', disabled = false, loading = false, compact = false, icon, accessibilityLabel }: { title: string; onPress: () => void; variant?: ButtonVariant; disabled?: boolean; loading?: boolean; compact?: boolean; icon?: ReactNode; accessibilityLabel?: string }) {
  const c = useTheme();
  const primary = variant === 'primary';
  const destructive = variant === 'destructive';
  const secondary = variant === 'secondary';
  const unavailable = disabled || loading;
  const background = primary ? c.primary : destructive ? c.danger : secondary ? c.tint : 'transparent';
  const pressedBackground = primary ? c.primaryPressed : destructive ? c.danger : secondary ? c.tint : c.header;
  const foreground = primary || destructive ? c.primaryText : c.primary;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel ?? title}
    accessibilityState={{ disabled: unavailable, busy: loading }}
    android_ripple={{ color: pressedBackground }}
    disabled={unavailable}
    hitSlop={4}
    onPress={onPress}
    style={({ pressed }) => ({
      backgroundColor: pressed ? pressedBackground : background,
      borderWidth: 1,
      borderColor: destructive ? c.danger : c.primary,
      paddingVertical: compact ? 8 : 12,
      paddingHorizontal: compact ? 12 : 16,
      borderRadius: tokens.radius.md,
      opacity: unavailable ? 0.55 : 1,
      transform: [{ scale: pressed && !unavailable ? 0.98 : 1 }],
      alignItems: 'center',
      minHeight: compact ? 40 : 48,
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
    })}
  >
    {loading ? <ActivityIndicator size="small" color={foreground} /> : icon}
    <Text style={{ color: foreground, fontSize: tokens.font.body, fontWeight: '700' }}>{loading ? 'Working…' : title}</Text>
  </Pressable>;
}
export function IconButton({ label, onPress, icon, variant = 'tertiary', disabled = false }: { label: string; onPress: () => void; icon: ReactNode; variant?: ButtonVariant; disabled?: boolean }) { return <Button title="" accessibilityLabel={label} onPress={onPress} icon={icon} variant={variant} disabled={disabled} compact />; }

// RAG status cell, like the indicator columns in MS Project.
export function HealthBadge({ health }: { health: string }) { const c = useTheme(); const color = health === 'Healthy' ? c.success : health === 'Critical' ? c.danger : c.warning; return <View accessibilityLabel={`Project health: ${health}`} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: c.header, borderWidth: 1, borderColor: c.border, borderRadius: tokens.radius.pill }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} /><Text style={{ color: c.text, fontWeight: '600', fontSize: tokens.font.small }}>{health}</Text></View>; }

export function Field({ label, value, onChangeText, multiline = false, placeholder }: { label: string; value: string; onChangeText: (value: string) => void; multiline?: boolean; placeholder?: string }) { const c = useTheme(); return <View style={{ gap: 4 }}><Text selectable style={{ color: c.text, fontWeight: '600', fontSize: tokens.font.small }}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} multiline={multiline} placeholder={placeholder ?? label} placeholderTextColor={c.muted} style={{ minHeight: multiline ? 88 : 44, padding: 10, color: c.text, borderWidth: 1, borderColor: c.border, borderRadius: tokens.radius.sm, textAlignVertical: multiline ? 'top' : 'center', backgroundColor: c.surface }} /></View>; }

// Compact native-feeling dropdown for statuses, filters, priorities, and other options.
export function Segmented<T extends string>({ label, options, value, onChange, disabled = false }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void; disabled?: boolean }) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  return <View style={{ gap: 4 }}>
    <Text selectable style={{ color: c.text, fontWeight: '600', fontSize: tokens.font.small }}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} disabled={disabled} accessibilityState={{ expanded: open, disabled }} onPress={() => setOpen(true)} style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: c.border, borderRadius: tokens.radius.sm, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', opacity: disabled || pressed ? 0.75 : 1 })}>
      <Text style={{ color: c.text, fontWeight: '600', fontSize: tokens.font.body }}>{value}</Text><Text style={{ color: c.primary, fontSize: 18 }}>▾</Text>
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Close ${label} options`} onPress={() => setOpen(false)} style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.45)' }}>
        <Pressable onPress={(event) => event.stopPropagation()} style={{ maxHeight: '80%', backgroundColor: c.surface, borderColor: c.border, borderWidth: 1, borderRadius: tokens.radius.md, padding: 8 }}>
          <Text selectable style={{ color: c.text, fontWeight: '800', fontSize: tokens.font.title, padding: 10 }}>{label}</Text>
          <ScrollView>{options.map((option) => { const active = option === value; return <Pressable key={option} accessibilityRole="radio" accessibilityLabel={`${label}: ${option}`} accessibilityState={{ checked: active }} onPress={() => { onChange(option); setOpen(false); }} style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, borderRadius: tokens.radius.sm, backgroundColor: active ? c.primary : pressed ? c.header : c.surface })}><Text style={{ color: active ? c.primaryText : c.text, fontWeight: active ? '800' : '600', fontSize: tokens.font.body }}>{option}</Text></Pressable>; })}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  </View>;
}

export function EmptyRow({ text }: { text: string }) { const c = useTheme(); return <Text selectable style={{ color: c.muted, fontStyle: 'italic' }}>{text}</Text>; }
