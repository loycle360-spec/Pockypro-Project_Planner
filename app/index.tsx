import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAppStore } from '@/src/stores/app-store';
import { Button, useTheme } from '@/components/ui';

export default function Index() {
  const { startup, onboardingComplete, initialize } = useAppStore();
  const c = useTheme();

  if (startup === 'ready') return <Redirect href={onboardingComplete ? '/(tabs)' : '/onboarding'} />;

  return <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16, backgroundColor: c.background }}>
    {startup === 'error' ? <>
      <Text accessibilityRole="alert" style={{ color: c.text, textAlign: 'center' }}>Pocket Project could not open its local database.</Text>
      <Button title="Try again" onPress={() => void initialize()} />
    </> : <ActivityIndicator accessibilityLabel="Opening Pocket Project" color={c.primary} />}
  </View>;
}
