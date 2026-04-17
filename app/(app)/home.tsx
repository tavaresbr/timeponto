import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { addPunch, listPunches, nextPunchType } from '../../src/services/punches';
import { colors, radius, spacing } from '../../src/theme';
import type { PunchRecord, PunchType } from '../../src/types';

function formatClock(date: Date): string {
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function HomeScreen() {
  const { user } = useAuth();
  const [now, setNow] = useState(new Date());
  const [punches, setPunches] = useState<PunchRecord[]>([]);
  const [locationStatus, setLocationStatus] = useState<
    'idle' | 'requesting' | 'granted' | 'denied'
  >('idle');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadPunches = useCallback(async () => {
    if (!user) return;
    setPunches(await listPunches(user.id));
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadPunches();
    }, [loadPunches]),
  );

  useEffect(() => {
    (async () => {
      setLocationStatus('requesting');
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationStatus(status === 'granted' ? 'granted' : 'denied');
    })();
  }, []);

  const next: PunchType = nextPunchType(punches);
  const isEntry = next === 'in';

  async function handlePunch() {
    if (!user || submitting) return;
    setSubmitting(true);
    try {
      let latitude: number | null = null;
      let longitude: number | null = null;
      let accuracy: number | null = null;

      if (locationStatus === 'granted') {
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        latitude = location.coords.latitude;
        longitude = location.coords.longitude;
        accuracy = location.coords.accuracy ?? null;
      }

      await addPunch({
        userId: user.id,
        type: next,
        timestamp: new Date().toISOString(),
        latitude,
        longitude,
        accuracy,
      });

      await loadPunches();
      Alert.alert(
        next === 'in' ? 'Entrada registrada' : 'Saída registrada',
        latitude !== null
          ? `Local: ${latitude.toFixed(5)}, ${longitude!.toFixed(5)}`
          : 'Sem localização registrada.',
      );
    } catch (err) {
      Alert.alert('Erro', err instanceof Error ? err.message : 'Falha ao bater ponto.');
    } finally {
      setSubmitting(false);
    }
  }

  const today = now.toISOString().slice(0, 10);
  const todayPunches = punches.filter((p) => p.timestamp.startsWith(today));

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.clockCard}>
          <Text style={styles.hello}>Olá, {user?.name.split(' ')[0]}</Text>
          <Text style={styles.clock}>{formatClock(now)}</Text>
          <Text style={styles.date}>{formatDate(now)}</Text>
        </View>

        <View
          style={[
            styles.statusPill,
            { backgroundColor: isEntry ? '#dcfce7' : '#fee2e2' },
          ]}>
          <Text
            style={[
              styles.statusText,
              { color: isEntry ? colors.success : colors.danger },
            ]}>
            {isEntry ? 'Próximo registro: ENTRADA' : 'Próximo registro: SAÍDA'}
          </Text>
        </View>

        <Pressable
          onPress={handlePunch}
          disabled={submitting}
          style={({ pressed }) => [
            styles.punchButton,
            { backgroundColor: isEntry ? colors.success : colors.danger },
            (pressed || submitting) && { opacity: 0.85 },
          ]}>
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.punchText}>{isEntry ? 'Bater ENTRADA' : 'Bater SAÍDA'}</Text>
          )}
        </Pressable>

        <View style={styles.locationCard}>
          <Text style={styles.cardTitle}>Geolocalização</Text>
          <Text style={styles.cardBody}>
            {locationStatus === 'granted' && 'Ativada. Seu ponto será registrado com GPS.'}
            {locationStatus === 'denied' &&
              'Permissão negada. Os pontos serão registrados sem GPS.'}
            {locationStatus === 'requesting' && 'Solicitando permissão...'}
            {locationStatus === 'idle' && 'Aguardando...'}
          </Text>
        </View>

        <View style={styles.todayCard}>
          <Text style={styles.cardTitle}>Registros de hoje</Text>
          {todayPunches.length === 0 ? (
            <Text style={styles.empty}>Nenhum registro ainda.</Text>
          ) : (
            todayPunches.map((p) => (
              <View key={p.id} style={styles.punchRow}>
                <Text
                  style={[
                    styles.punchBadge,
                    { color: p.type === 'in' ? colors.success : colors.danger },
                  ]}>
                  {p.type === 'in' ? '➜ Entrada' : '⇦ Saída'}
                </Text>
                <Text style={styles.punchTime}>
                  {new Date(p.timestamp).toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, gap: spacing.md },
  clockCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  hello: { color: '#e6fffb', fontSize: 14, fontWeight: '600' },
  clock: { color: '#fff', fontSize: 52, fontWeight: '800', marginTop: spacing.xs },
  date: { color: '#e6fffb', fontSize: 14, marginTop: spacing.xs, textTransform: 'capitalize' },
  statusPill: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  statusText: { fontWeight: '700', fontSize: 13 },
  punchButton: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    alignItems: 'center',
  },
  punchText: { color: '#fff', fontWeight: '800', fontSize: 20, letterSpacing: 1 },
  locationCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  todayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  cardBody: { color: colors.muted, marginTop: spacing.xs, fontSize: 13 },
  empty: { color: colors.muted, fontStyle: 'italic' },
  punchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  punchBadge: { fontWeight: '700' },
  punchTime: { color: colors.text, fontVariant: ['tabular-nums'] },
});
