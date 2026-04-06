import React, {useCallback, useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Pressable,
  Modal,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {fetchMedications, deleteMedication} from '../../store/reducers/medicationSlice';
import {logout} from '../../store/reducers/authSlice';
import Button from '../../components/Button';
import Card from '../../components/Card';
import PillImage from '../../components/PillImage';
import {COLORS, SIZES, SHADOWS} from '../../constants/theme';
import {
  formatDate,
  formatTime,
  getTimeFromString,
  isSameDay,
  formatFrequencyLabel,
} from '../../utils/helpers';
import {fetchAdherenceLog} from '../../store/reducers/adherenceSlice';

const HERO_PILLS = ['Coordinated Care', 'Smart Reminders', 'Peace of Mind'];

const DashboardScreen = ({navigation}) => {
  const dispatch = useDispatch();
  const {user} = useSelector(state => state.auth);
  const {medications, isLoading} = useSelector(state => state.medication);
  const {logs: adherenceLogs, isLoading: adherenceLoading} = useSelector(state => state.adherence);
  const [menuVisible, setMenuVisible] = useState(false);
  const [trendRange, setTrendRange] = useState('7d');
  const [refreshing, setRefreshing] = useState(false);

  const elderId = user?.elderId;
  const accessCode = user?.elderAccessCode;
  const elderName = user?.elderName || 'your elder';

  const caregiverFirstName = useMemo(() => {
    const raw = (user?.name || '').trim();
    if (!raw) {
      return 'there';
    }
    return raw.split(' ')[0];
  }, [user?.name]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => setMenuVisible(prev => !prev)}
          hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
          activeOpacity={0.7}>
          <Text style={styles.headerIconText}>⋯</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => setMenuVisible(false));
    return unsubscribe;
  }, [navigation]);

  const trendOptions = useMemo(
    () => [
      {label: '7 days', value: '7d'},
      {label: '30 days', value: '30d'},
    ],
    [],
  );

  const parseScheduleTime = useCallback(timeValue => {
    if (!timeValue) {
      return null;
    }
    const asDate = new Date(timeValue);
    if (!Number.isNaN(asDate.getTime())) {
      return asDate;
    }
    if (typeof timeValue === 'string') {
      return getTimeFromString(timeValue);
    }
    return null;
  }, []);

  const resolveScheduleLabel = useCallback(timeValue => {
    if (!timeValue) {
      return '--:--';
    }
    const parsed = parseScheduleTime(timeValue);
    if (parsed) {
      return formatTime(parsed);
    }
    if (typeof timeValue === 'string') {
      return timeValue;
    }
    return '--:--';
  }, [parseScheduleTime]);

  useEffect(() => {
    if (elderId) {
      dispatch(fetchMedications(elderId));
    }
  }, [dispatch, elderId]);

  useEffect(() => {
    if (elderId) {
      dispatch(fetchAdherenceLog(elderId));
    }
  }, [dispatch, elderId]);

  const onRefresh = useCallback(() => {
    if (!elderId) {
      return;
    }
    setRefreshing(true);
    Promise.all([
      dispatch(fetchMedications(elderId)).unwrap().catch(() => {}),
      dispatch(fetchAdherenceLog(elderId)).unwrap().catch(() => {}),
    ]).finally(() => setRefreshing(false));
  }, [dispatch, elderId]);

  const stats = useMemo(() => {
    const items = Array.isArray(medications) ? medications : [];
    if (!items.length) {
      return {
        total: 0,
        todayCount: 0,
        scheduleCount: 0,
        nextMedication: null,
        todaysList: [],
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayDayIndex = today.getDay();

    const enriched = items.map(item => {
      const scheduleDate = parseScheduleTime(item.scheduleTime);
      const startDate = item.startDate ? new Date(item.startDate) : null;
      if (startDate) {
        startDate.setHours(0, 0, 0, 0);
      }
      return {
        ...item,
        scheduleDate,
        startDate,
      };
    });

    const todaysList = enriched
      .filter(item => {
        if (!item.scheduleDate) {
          return false;
        }
        if (item.startDate && item.startDate > today) {
          return false;
        }
        if (
          item.frequency === 'weekly' &&
          Array.isArray(item.daysOfWeek) &&
          item.daysOfWeek.length > 0 &&
          !item.daysOfWeek.includes(todayDayIndex)
        ) {
          return false;
        }
        if (item.frequency === 'as-needed') {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.scheduleDate - b.scheduleDate);

    const uniqueTimes = new Set(
      todaysList.map(item =>
        item.scheduleDate.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      ),
    );

    return {
      total: items.length,
      todayCount: todaysList.length,
      scheduleCount: uniqueTimes.size,
      nextMedication: todaysList[0] || null,
      todaysList,
    };
  }, [medications, parseScheduleTime]);

  const allMedications = useMemo(() => {
    if (!Array.isArray(medications) || medications.length === 0) {
      return [];
    }

    return medications
      .map(item => {
        const start = item.startDate ? new Date(item.startDate) : null;
        const startValid = start && !Number.isNaN(start.getTime()) ? start : null;
        const schedule = parseScheduleTime(item.scheduleTime);
        return {
          original: item,
          start: startValid,
          schedule: schedule && !Number.isNaN(schedule.getTime()) ? schedule : null,
        };
      })
      .sort((a, b) => {
        const {start: aStart, schedule: aSchedule} = a;
        const {start: bStart, schedule: bSchedule} = b;

        if (aStart && bStart && aStart.getTime() !== bStart.getTime()) {
          return aStart - bStart;
        }
        if (aStart && !bStart) {
          return -1;
        }
        if (!aStart && bStart) {
          return 1;
        }

        if (aSchedule && bSchedule && aSchedule.getTime() !== bSchedule.getTime()) {
          return aSchedule - bSchedule;
        }
        if (aSchedule && !bSchedule) {
          return -1;
        }
        if (!aSchedule && bSchedule) {
          return 1;
        }

        const aName = a.original.name || '';
        const bName = b.original.name || '';
        return aName.localeCompare(bName);
      })
      .map(entry => entry.original);
  }, [medications, parseScheduleTime]);

  const allMedicationsSummary = useMemo(() => {
    if (!allMedications.length) {
      return '';
    }

    const asNeeded = allMedications.filter(item => item.frequency === 'as-needed').length;
    const scheduled = allMedications.length - asNeeded;

    if (asNeeded && scheduled) {
      return `${scheduled} scheduled • ${asNeeded} as-needed`;
    }
    if (scheduled) {
      return `${scheduled} scheduled`;
    }
    return `${asNeeded} as-needed`;
  }, [allMedications]);

  const nextDoseTime = useMemo(() => {
    if (!stats.nextMedication) {
      return '--:--';
    }
    const {scheduleDate, scheduleTime} = stats.nextMedication;
    if (scheduleDate) {
      return scheduleDate.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return resolveScheduleLabel(scheduleTime);
  }, [resolveScheduleLabel, stats.nextMedication]);

  const nextDoseName = stats.nextMedication?.name || '';

  const medicationSubtitle = useMemo(() => {
    const count = stats.todayCount;
    if (!count) {
      return `Nothing scheduled for ${elderName} today.`;
    }
    return `Preparing ${count} reminder${count > 1 ? 's' : ''} for ${elderName} today.`;
  }, [elderName, stats.todayCount]);

  const showAccessCode = useCallback(() => {
    if (accessCode) {
      Alert.alert('Elder Access Code', `${accessCode}\nShare this with ${elderName}.`);
    } else {
      Alert.alert('Access Code Unavailable', 'Sign up again to generate a new elder access code.');
    }
  }, [accessCode, elderName]);

  const quickActions = useMemo(
    () => [
      {
        key: 'add',
        title: 'Add Medication',
        subtitle: 'Create a new reminder',
        icon: '+',
        onPress: () => navigation.navigate('AddMedication'),
      },
      {
        key: 'log',
        title: 'Adherence Log',
        subtitle: 'Review the history',
        icon: 'L',
        onPress: () => navigation.navigate('AdherenceLog'),
      },
      {
        key: 'share',
        title: 'Share Access',
        subtitle: 'Show elder login code',
        icon: '#',
        onPress: showAccessCode,
      },
    ],
    [navigation, showAccessCode],
  );

  const confirmDeleteMedication = useCallback(
    medicationId => {
      Alert.alert(
        'Delete Medication',
        'Are you sure you want to remove this medication?',
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => dispatch(deleteMedication(medicationId)),
          },
        ],
      );
    },
    [dispatch],
  );

  const handleLogout = useCallback(() => {
    dispatch(logout());
  }, [dispatch]);

  const trendData = useMemo(() => {
    const logs = Array.isArray(adherenceLogs) ? adherenceLogs : [];
    if (!logs.length) {
      return {series: [], maxTotal: 0};
    }

    const getTimestamp = log => log?.actualTime || log?.timestamp || log?.createdAt;

    if (trendRange === '7d') {
      const series = [];
      let maxTotal = 0;

      for (let offset = 6; offset >= 0; offset -= 1) {
        const target = new Date();
        target.setHours(0, 0, 0, 0);
        target.setDate(target.getDate() - offset);

        let taken = 0;
        let missed = 0;

        logs.forEach(log => {
          const ts = getTimestamp(log);
          if (!ts) {
            return;
          }
          if (isSameDay(ts, target)) {
            if (log.status === 'taken') {
              taken += 1;
            } else {
              missed += 1;
            }
          }
        });

        const total = taken + missed;
        maxTotal = Math.max(maxTotal, total);

        series.push({
          label: target.toLocaleDateString('en-IN', {weekday: 'short'}),
          taken,
          missed,
          total,
        });
      }

      return {series, maxTotal};
    }

    const series = [];
    let maxTotal = 0;
    let periodEnd = new Date();
    periodEnd.setHours(23, 59, 59, 999);

    for (let index = 0; index < 4; index += 1) {
      const periodStart = new Date(periodEnd);
      periodStart.setDate(periodStart.getDate() - 6);
      periodStart.setHours(0, 0, 0, 0);

      let taken = 0;
      let missed = 0;

      logs.forEach(log => {
        const ts = getTimestamp(log);
        if (!ts) {
          return;
        }
        const when = new Date(ts);
        if (when >= periodStart && when <= periodEnd) {
          if (log.status === 'taken') {
            taken += 1;
          } else {
            missed += 1;
          }
        }
      });

      const total = taken + missed;
      maxTotal = Math.max(maxTotal, total);

      series.unshift({
        label: `${periodStart.toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
        })} - ${periodEnd.toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
        })}`,
        taken,
        missed,
        total,
      });

      periodEnd = new Date(periodStart);
      periodEnd.setDate(periodEnd.getDate() - 1);
      periodEnd.setHours(23, 59, 59, 999);
    }

    return {series, maxTotal};
  }, [adherenceLogs, trendRange]);

  const renderMedicationCard = useCallback(
    medication => {
      const frequencyLabel = formatFrequencyLabel(medication.frequency, medication.daysOfWeek);
      const startLabel = medication.startDate ? formatDate(medication.startDate) : null;

      const handleEdit = () => {
        const payload = {...medication};
        delete payload.scheduleDate;
        if (payload.startDate instanceof Date) {
          payload.startDate = payload.startDate.toISOString();
        }
        navigation.navigate('EditMedication', {medication: payload});
      };

      return (
        <Card key={medication._id} style={styles.medicationCard}>
          <View style={styles.medicationHeader}>
            <View>
              <View style={styles.medicationChipRow}>
                <Text style={styles.medicationChip}>
                  {resolveScheduleLabel(medication.scheduleTime)}
                </Text>
                {frequencyLabel && frequencyLabel !== '—' ? (
                  <Text style={styles.medicationChipSecondary}>{frequencyLabel}</Text>
                ) : null}
              </View>
              <Text style={styles.medicationName}>{medication.name}</Text>
              <Text style={styles.medicationDosage}>{medication.dosage}</Text>
              {startLabel ? (
                <Text style={styles.medicationStart}>Starts {startLabel}</Text>
              ) : null}
            </View>
            <TouchableOpacity style={styles.editPill} onPress={handleEdit}>
              <Text style={styles.editPillText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.medicationBody}>
            <PillImage imageUri={medication.imageUrl} size="small" />
            <View style={styles.medicationInfo}>
              <Text style={styles.medicationInstructions}>
                {medication.instructions || 'No special instructions.'}
              </Text>
            </View>
          </View>

          <View style={styles.cardFooter}>
            <TouchableOpacity
              style={styles.deleteLink}
              onPress={() => confirmDeleteMedication(medication._id)}>
              <Text style={styles.deleteLinkText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </Card>
      );
    },
    [confirmDeleteMedication, navigation, resolveScheduleLabel],
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isLoading || adherenceLoading}
            onRefresh={onRefresh}
          />
        }>
        <View style={styles.hero}>
          <Text style={styles.heroGreeting}>Hi {caregiverFirstName}</Text>
          <Text style={styles.heroSubtext}>
            You're supporting {elderName}. Here is today's plan.
          </Text>
          <View style={styles.heroPills}>
            {HERO_PILLS.map(pill => (
              <Text key={pill} style={styles.heroPill}>
                {pill}
              </Text>
            ))}
          </View>
        </View>

        <Card style={styles.accessCard}>
          <View style={styles.accessLeft}>
            <Text style={styles.accessLabel}>Elder access code</Text>
            <Text style={styles.accessDescription}>
              Share this secure code with {elderName} so they can log in to their app.
            </Text>
            <View style={styles.accessBadgeRow}>
              <View style={styles.accessCodeChip}>
                <Text style={styles.accessCode}>{accessCode || 'Unavailable'}</Text>
              </View>
              <TouchableOpacity style={styles.copyLink} onPress={showAccessCode}>
                <Text style={styles.copyLinkText}>View</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        <View style={styles.statRow}>
          <View style={[styles.statCard, styles.statPrimary]}>
            <Text style={styles.statLabel}>Active medications</Text>
            <Text style={styles.statValue}>{stats.total}</Text>
          </View>
          <View style={[styles.statCard, styles.statSecondary]}>
            <Text style={styles.statLabel}>Next dose</Text>
            <Text style={styles.statValue}>{nextDoseTime}</Text>
            {nextDoseName ? <Text style={styles.statDetail}>{nextDoseName}</Text> : null}
          </View>
          <View style={[styles.statCard, styles.statTertiary]}>
            <Text style={styles.statLabel}>Daily slots</Text>
            <Text style={styles.statValue}>{stats.scheduleCount}</Text>
          </View>
        </View>

        <Card style={styles.trendCard}>
          <View style={styles.trendHeader}>
            <Text style={styles.trendTitle}>Adherence trends</Text>
            <View style={styles.trendToggle}>
              {trendOptions.map(option => {
                const isActive = trendRange === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[styles.trendToggleButton, isActive && styles.trendToggleButtonActive]}
                    onPress={() => setTrendRange(option.value)}
                    activeOpacity={0.8}>
                    <Text
                      style={[styles.trendToggleText, isActive && styles.trendToggleTextActive]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {trendData.maxTotal === 0 ? (
            <Text style={styles.trendEmpty}>
              No adherence data yet. Encourage your elder to log their doses so trends appear here.
            </Text>
          ) : (
            <View style={styles.chartRow}>
              {trendData.series.map(bar => {
                const maxValue = trendData.maxTotal || 1;
                const takenHeight = bar.taken ? Math.max((bar.taken / maxValue) * 100, 6) : 0;
                const missedHeight = bar.missed ? Math.max((bar.missed / maxValue) * 100, 6) : 0;
                return (
                  <View key={bar.label} style={styles.chartColumn}>
                    <View style={styles.chartBarShell}>
                      {bar.missed ? (
                        <View
                          style={[
                            styles.chartSegmentMissed,
                            {height: `${Math.min(missedHeight, 100)}%`},
                          ]}
                        />
                      ) : null}
                      {bar.taken ? (
                        <View
                          style={[
                            styles.chartSegmentTaken,
                            {height: `${Math.min(takenHeight, 100)}%`},
                          ]}
                        />
                      ) : null}
                    </View>
                    <Text style={styles.chartLabel}>{bar.label}</Text>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendDotTaken]} />
              <Text style={styles.legendText}>Taken</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.legendDotMissed]} />
              <Text style={styles.legendText}>Missed</Text>
            </View>
          </View>
        </Card>

        <View style={styles.quickActions}>
          {quickActions.map(action => (
            <TouchableOpacity
              key={action.key}
              style={styles.quickAction}
              onPress={action.onPress}
              activeOpacity={0.85}>
              <Text style={styles.actionIcon}>{action.icon}</Text>
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {allMedications.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>All medications</Text>
              {allMedicationsSummary ? (
                <Text style={styles.sectionSubtitle}>{allMedicationsSummary}</Text>
              ) : null}
            </View>
            {allMedications.map(medication => {
              const card = renderMedicationCard(medication);
              return React.cloneElement(card, {key: `${medication._id}-all`});
            })}
          </>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Schedule</Text>
          <Text style={styles.sectionSubtitle}>{medicationSubtitle}</Text>
        </View>

        {stats.total === 0 ? (
          <Card style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No medications yet</Text>
            <Text style={styles.emptyDescription}>
              Create the first reminder and we will keep you and {elderName} on track.
            </Text>
            <Button
              title="Add Medication"
              onPress={() => navigation.navigate('AddMedication')}
              style={styles.emptyButton}
            />
          </Card>
        ) : stats.todayCount === 0 ? (
          <Card style={styles.emptyTodayCard}>
            <Text style={styles.emptyTodayTitle}>All clear for today</Text>
            <Text style={styles.emptyTodaySubtitle}>
              No scheduled doses today. Check back tomorrow or add a new medication.
            </Text>
          </Card>
        ) : (
          stats.todaysList.map(renderMedicationCard)
        )}
      </ScrollView>

      <Modal
        transparent
        animationType="fade"
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}>
        <View style={styles.menuOverlay}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={() => setMenuVisible(false)}
          />
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                Alert.alert('Profile', 'Profile & settings are coming soon.');
              }}>
              <Text style={styles.menuItemText}>Profile & settings</Text>
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => {
                setMenuVisible(false);
                handleLogout();
              }}>
              <Text style={[styles.menuItemText, styles.menuItemDanger]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: SIZES.padding * 4,
  },
  headerIcon: {
    marginRight: SIZES.padding,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  headerIconText: {
    fontSize: SIZES.h2,
    color: COLORS.primary,
    fontWeight: '700',
  },
  hero: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.padding * 2,
    paddingTop: SIZES.padding * 3,
    paddingBottom: SIZES.padding * 3,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginBottom: -SIZES.padding * 3,
  },
  heroGreeting: {
    fontSize: SIZES.h1,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroSubtext: {
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 8,
    lineHeight: 22,
  },
  heroPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    marginHorizontal: -6,
  },
  heroPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: SIZES.small,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginHorizontal: 6,
    marginBottom: 8,
  },
  accessCard: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding * 4,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.borderRadius * 1.5,
    padding: SIZES.padding * 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderLeftWidth: 6,
    borderLeftColor: COLORS.secondary,
    ...SHADOWS.large,
  },
  accessLeft: {
    flex: 1,
    paddingRight: SIZES.padding,
  },
  accessLabel: {
    fontSize: SIZES.small,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  accessDescription: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  accessBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  accessCodeChip: {
    backgroundColor: 'rgba(74,144,226,0.1)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  accessCode: {
    fontSize: SIZES.h3,
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: 4,
  },
  copyLink: {
    marginLeft: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(74,144,226,0.12)',
  },
  copyLinkText: {
    color: COLORS.primary,
    fontSize: SIZES.small,
    fontWeight: '600',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding * 1.5,
  },
  statCard: {
    flex: 1,
    borderRadius: SIZES.borderRadius * 1.4,
    padding: SIZES.padding,
    marginHorizontal: 6,
    ...SHADOWS.medium,
  },
  statPrimary: {
    backgroundColor: '#E8F2FF',
  },
  statSecondary: {
    backgroundColor: '#F2FFF6',
  },
  statTertiary: {
    backgroundColor: '#FFF7E6',
  },
  statLabel: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: SIZES.h2,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  statDetail: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  trendCard: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding * 1.5,
    padding: SIZES.padding * 1.25,
    borderRadius: SIZES.borderRadius * 1.5,
    backgroundColor: COLORS.surface,
    ...SHADOWS.small,
  },
  trendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SIZES.padding,
  },
  trendTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  trendToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.lightGray,
    borderRadius: 18,
    padding: 4,
  },
  trendToggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  trendToggleButtonActive: {
    backgroundColor: COLORS.white,
    ...SHADOWS.small,
  },
  trendToggleText: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  trendToggleTextActive: {
    color: COLORS.textPrimary,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    marginTop: SIZES.padding,
    paddingHorizontal: 4,
  },
  chartColumn: {
    alignItems: 'center',
    marginHorizontal: 6,
    flexGrow: 0,
    flexShrink: 0,
    width: 52,
    marginBottom: 12,
  },
  chartBarShell: {
    width: '100%',
    maxWidth: 52,
    height: 140,
    borderRadius: 10,
    backgroundColor: 'rgba(74,144,226,0.12)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  chartSegmentMissed: {
    backgroundColor: COLORS.error,
    width: '100%',
  },
  chartSegmentTaken: {
    backgroundColor: COLORS.success,
    width: '100%',
  },
  chartLabel: {
    marginTop: 8,
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  trendEmpty: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: SIZES.padding,
    textAlign: 'center',
    lineHeight: 20,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SIZES.padding,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendDotTaken: {
    backgroundColor: COLORS.success,
  },
  legendDotMissed: {
    backgroundColor: COLORS.error,
  },
  legendText: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding * 1.5,
    marginBottom: -12,
  },
  quickAction: {
    flexBasis: '30%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.borderRadius * 1.4,
    padding: SIZES.padding,
    ...SHADOWS.small,
    marginRight: 12,
    marginBottom: 12,
  },
  actionIcon: {
    fontSize: SIZES.h2,
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionTitle: {
    fontSize: SIZES.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 10,
  },
  actionSubtitle: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  sectionHeader: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding * 2,
    marginBottom: SIZES.padding,
  },
  sectionTitle: {
    fontSize: SIZES.h2,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  sectionSubtitle: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  emptyState: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding,
    padding: SIZES.padding * 1.5,
    borderRadius: SIZES.borderRadius * 1.5,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  emptyTitle: {
    fontSize: SIZES.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  emptyDescription: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  emptyButton: {
    marginTop: SIZES.padding * 1.5,
    width: '100%',
  },
  emptyTodayCard: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding,
    padding: SIZES.padding * 1.5,
    borderRadius: SIZES.borderRadius * 1.5,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    ...SHADOWS.small,
  },
  emptyTodayTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptyTodaySubtitle: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  medicationCard: {
    marginHorizontal: SIZES.padding,
    marginVertical: 8,
  },
  medicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  medicationChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  medicationChip: {
    backgroundColor: 'rgba(74,144,226,0.15)',
    color: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    fontSize: SIZES.small,
    fontWeight: '600',
    marginRight: 8,
  },
  medicationChipSecondary: {
    backgroundColor: 'rgba(80,200,120,0.14)',
    color: COLORS.secondaryDark,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    fontSize: SIZES.small,
    fontWeight: '600',
    textTransform: 'capitalize',
    marginRight: 8,
  },
  editPill: {
    backgroundColor: 'rgba(74,144,226,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  editPillText: {
    color: COLORS.primary,
    fontSize: SIZES.small,
    fontWeight: '600',
  },
  medicationBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  medicationInfo: {
    flex: 1,
    marginLeft: 16,
  },
  medicationName: {
    fontSize: SIZES.h3,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  medicationDosage: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  medicationStart: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  medicationInstructions: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: SIZES.padding,
  },
  deleteLink: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  deleteLinkText: {
    color: COLORS.error,
    fontSize: SIZES.small,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 16,
  },
  menuContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingVertical: 8,
    width: 200,
    ...SHADOWS.medium,
  },
  menuItem: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  menuItemText: {
    fontSize: SIZES.body,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  menuItemDanger: {
    color: COLORS.error,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.lightGray,
    marginVertical: 4,
  },
});

export default DashboardScreen;
