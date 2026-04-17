import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { formatMinutes, groupByDay, listPunches } from '../../src/services/punches';
import { colors, radius, spacing } from '../../src/theme';
import type { DaySummary, PunchRecord } from '../../src/types';

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export default function HistoryScreen() {
  const { user } = useAuth();
  const [records, setRecords] = useState<PunchRecord[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      listPunches(user.id).then(setRecords);
    }, [user]),
  );

  const days: DaySummary[] = useMemo(() => groupByDay(records), [records]);
  const totalMinutes = useMemo(
    () => days.reduce((sum, d) => sum + d.totalMinutes, 0),
    [days],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Total trabalhado</Text>
        <Text style={styles.summaryValue}>{formatMinutes(totalMinutes)}</Text>
        <Text style={styles.summaryCaption}>
          {records.length} registro{records.length === 1 ? '' : 's'} • {days.length} dia
          {days.length === 1 ? '' : 's'}
        </Text>
      </View>

      <FlatList
        data={days}
        keyExtractor={(item) => item.date}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.empty}>Nenhum registro. Bata seu primeiro ponto!</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <Text style={styles.dayLabel}>{formatDayLabel(item.date)}</Text>
              <Text style={styles.dayTotal}>{formatMinutes(item.totalMinutes)}</Text>
            </View>
            {item.punches.map((p) => (
              <View key={p.id} style={styles.punchRow}>
                <View style={styles.punchLeft}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: p.type === 'in' ? colors.success : colors.danger },
                    ]}
                  />
                  <Text style={styles.punchLabel}>
                    {p.type === 'in' ? 'Entrada' : 'Saída'}
                  </Text>
                </View>
                <View style={styles.punchRight}>
                  <Text style={styles.punchTime}>{formatTime(p.timestamp)}</Text>
                  {p.latitude !== null && (
                    <Text style={styles.punchGeo}>
                      GPS {p.latitude.toFixed(3)}, {p.longitude!.toFixed(3)}
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  summary: {
    backgroundColor: colors.primary,
    margin: spacing.lg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
  },
  summaryLabel: { color: '#e6fffb', fontSize: 13, fontWeight: '600' },
  summaryValue: { color: '#fff', fontSize: 42, fontWeight: '800', marginTop: spacing.xs },
  summaryCaption: { color: '#e6fffb', fontSize: 12, marginTop: spacing.xs },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
  dayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  dayLabel: { fontWeight: '700', color: colors.text, textTransform: 'capitalize' },
  dayTotal: { fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] },
  punchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  punchLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  punchRight: { alignItems: 'flex-end' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  punchLabel: { color: colors.text, fontWeight: '600' },
  punchTime: { color: colors.text, fontVariant: ['tabular-nums'], fontWeight: '600' },
  punchGeo: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
