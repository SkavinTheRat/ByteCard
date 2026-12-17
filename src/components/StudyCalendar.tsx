import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useReducedMotion,
} from 'react-native-reanimated';
import { getDailySeries, getSetting, getStreak, setSetting } from '@/db/repository';
import { zh } from '@/i18n/zh';
import { showToast } from '@/store/toastStore';
import { colors, radius, space, stroke, type, useThemedStyles } from '@/theme';
import type { DailyStat } from '@/types';
import {
  buildMonthDays,
  buildWeekDays,
  countMonthStudyDays,
  shiftMonth,
  type CalendarDay,
} from '@/utils/calendar';

function DayCell({ day, month }: { day: CalendarDay; month: boolean }) {
  const { styles } = useThemedStyles(staticStyles);
  return (
    <View style={[styles.dayCell, !month && styles.weekCell]}>
      <View
        accessibilityLabel={day.key}
        accessibilityState={{ selected: day.today }}
        style={[
          styles.day,
          day.studied && styles.studied,
          day.today && styles.today,
          (!day.currentMonth || day.future) && styles.future,
        ]}
      >
        <Text style={[styles.dayText, day.today && styles.todayText]}>
          {day.today ? zh.me.today : day.day}
        </Text>
      </View>
    </View>
  );
}

export function StudyCalendar() {
  const { styles, colors } = useThemedStyles(staticStyles);
  const reduceMotion = useReducedMotion();
  const duration = reduceMotion ? 0 : 180;
  const [visible, setVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [monthOpen, setMonthOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [records, setRecords] = useState<DailyStat[]>([]);
  const [streak, setStreak] = useState(0);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getDailySeries(400), getStreak(), getSetting('calendar_visible')])
        .then(([daily, currentStreak, setting]) => {
          setRecords(daily);
          setStreak(currentStreak);
          setVisible(setting !== 'false');
          setFailed(false);
        })
        .catch((error: unknown) => {
          console.warn('签到日历读取失败', error);
          setFailed(true);
        });
    }, []),
  );

  async function toggleVisible(value: boolean): Promise<void> {
    const previous = visible;
    setVisible(value);
    setSaving(true);
    try {
      await setSetting('calendar_visible', String(value));
    } catch (error: unknown) {
      console.warn('日历开关保存失败', error);
      setVisible(previous);
      showToast(zh.me.loadError);
    } finally {
      setSaving(false);
    }
  }

  function toggleMonth(): void {
    if (monthOpen) {
      setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    }
    setMonthOpen((current) => !current);
  }

  const days = monthOpen
    ? buildMonthDays(month, records)
    : buildWeekDays(new Date(), records);

  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{zh.me.calendar}</Text>
        <Switch
          accessibilityLabel={zh.me.showCalendar}
          accessibilityState={{ checked: visible, disabled: saving }}
          disabled={saving}
          onValueChange={(value) => void toggleVisible(value)}
          thumbColor={visible ? colors.primary : colors.textMute}
          trackColor={{ false: colors.border, true: colors.primaryDim }}
          value={visible}
        />
      </View>
      <Animated.View layout={LinearTransition.duration(duration)}>
        {visible ? (
          <Animated.View
            entering={FadeIn.duration(duration)}
            exiting={FadeOut.duration(duration)}
            style={styles.card}
          >
            <View style={styles.monthRow}>
              {monthOpen ? (
                <Pressable
                  accessibilityLabel={zh.me.previousMonth}
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setMonth((current) => shiftMonth(current, -1))}
                  style={styles.monthAction}
                >
                  <Ionicons color={colors.textDim} name="chevron-back" size={18} />
                </Pressable>
              ) : null}
              <Pressable
                accessibilityLabel={monthOpen ? zh.me.collapseMonth : zh.me.expandMonth}
                accessibilityRole="button"
                onPress={toggleMonth}
                style={styles.monthTitleButton}
              >
                <Text style={styles.monthTitle}>
                  {zh.me.monthTitle(month.getFullYear(), month.getMonth() + 1)}
                </Text>
              </Pressable>
              <Text style={styles.streak}>{zh.me.streakDays(streak)}</Text>
              {monthOpen ? (
                <Pressable
                  accessibilityLabel={zh.me.nextMonth}
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setMonth((current) => shiftMonth(current, 1))}
                  style={styles.monthAction}
                >
                  <Ionicons color={colors.textDim} name="chevron-forward" size={18} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.weekdays}>
              {zh.me.weekdays.map((day) => (
                <Text key={day} style={styles.weekday}>{day}</Text>
              ))}
            </View>
            <View style={styles.days}>
              {days.map((day) => <DayCell key={day.key} day={day} month={monthOpen} />)}
            </View>
            {monthOpen ? (
              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  {zh.me.studyDays(countMonthStudyDays(month, records))}
                </Text>
                <Text style={styles.footerAccent}>{zh.me.streakDays(streak)}</Text>
              </View>
            ) : null}
          </Animated.View>
        ) : null}
      </Animated.View>
      {failed ? <Text style={styles.error}>{zh.me.loadError}</Text> : null}
    </View>
  );
}

const staticStyles = StyleSheet.create({
  section: { gap: space.sm },
  titleRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center' },
  title: { ...type.title, color: colors.text, flex: 1 },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: space.lg },
  monthRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center' },
  monthAction: { width: 32, minHeight: 44, justifyContent: 'center' },
  monthTitleButton: { minHeight: 44, justifyContent: 'center', flex: 1 },
  monthTitle: { ...type.body, color: colors.text, fontWeight: '600' },
  streak: { ...type.caption, color: colors.textDim },
  weekdays: { flexDirection: 'row', marginTop: space.sm },
  weekday: { ...type.caption, color: colors.textDim, flex: 1, textAlign: 'center' },
  days: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space.xs },
  dayCell: { width: '14.2857%', alignItems: 'center', paddingVertical: space.xs },
  weekCell: { flex: 1 },
  day: {
    width: 38,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: stroke.hair,
    borderColor: 'transparent',
  },
  studied: { borderColor: colors.primaryDim },
  today: { borderColor: colors.primary, borderWidth: stroke.thick },
  future: { opacity: 0.38 },
  dayText: { ...type.small, color: colors.text },
  todayText: { color: colors.primary },
  footer: { minHeight: 44, flexDirection: 'row', alignItems: 'center', marginTop: space.sm },
  footerText: { ...type.caption, color: colors.textDim, flex: 1 },
  footerAccent: { ...type.caption, color: colors.primary },
  error: { ...type.caption, color: colors.danger },
});
