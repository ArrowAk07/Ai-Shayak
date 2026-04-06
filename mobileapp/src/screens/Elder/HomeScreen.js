import React, {useCallback, useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Pressable,
  Alert,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {fetchMedications} from '../../store/reducers/medicationSlice';
import {logout} from '../../store/reducers/authSlice';
import Card from '../../components/Card';
import PillImage from '../../components/PillImage';
import Button from '../../components/Button';
import {COLORS, SIZES, SHADOWS} from '../../constants/theme';
import {
  formatDate,
  formatTime,
  getTimeFromString,
  isSameDay,
  formatFrequencyLabel,
} from '../../utils/helpers';

const HomeScreen = ({navigation}) => {
  const dispatch = useDispatch();
  const {user} = useSelector(state => state.auth);
  const {medications} = useSelector(state => state.medication);
  const [menuVisible, setMenuVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const elderId = user?.elderId;

  useEffect(() => {
    if (elderId) {
      dispatch(fetchMedications(elderId));
    }
  }, [dispatch, elderId]);

  const onRefresh = useCallback(() => {
    if (!elderId) {
      return;
    }
    setRefreshing(true);
    dispatch(fetchMedications(elderId))
      .unwrap()
      .catch(() => {})
      .finally(() => setRefreshing(false));
  }, [dispatch, elderId]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      return 'Good Morning';
    }
    if (hour < 18) {
      return 'Good Afternoon';
    }
    return 'Good Evening';
  }, []);

  const stats = useMemo(() => {
    const items = Array.isArray(medications) ? medications : [];

    if (!items.length) {
      return {
        list: [],
        ordered: [],
        nextMedication: null,
        upcomingInMinutes: null,
        total: 0,
        uniqueTimes: 0,
        instructionsCount: 0,
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayDayIndex = today.getDay();

    const enriched = items.map(item => {
      let startDate = item.startDate ? new Date(item.startDate) : null;
      if (startDate) {
        if (Number.isNaN(startDate.getTime())) {
          startDate = null;
        } else {
          startDate.setHours(0, 0, 0, 0);
        }
      }

      let lastTakenAt = item.lastTakenAt ? new Date(item.lastTakenAt) : null;
      if (lastTakenAt && Number.isNaN(lastTakenAt.getTime())) {
        lastTakenAt = null;
      }

      let scheduleCandidate = item.scheduleTime
        ? getTimeFromString(item.scheduleTime) || new Date(item.scheduleTime)
        : null;
      if (scheduleCandidate && Number.isNaN(scheduleCandidate.getTime())) {
        scheduleCandidate = null;
      }

      return {
        ...item,
        startDate,
        lastTakenAt,
        scheduled: scheduleCandidate,
      };
    });

    const todaysList = enriched.filter(item => {
      if (item.frequency === 'as-needed') {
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
      if (item.lastStatus === 'taken' && item.lastTakenAt) {
        return !isSameDay(item.lastTakenAt, today);
      }
      return true;
    });

    const withSchedule = todaysList
      .filter(item => item.scheduled && !Number.isNaN(item.scheduled.getTime()))
      .sort((a, b) => a.scheduled - b.scheduled);

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    let nextMedication = null;
    let upcomingInMinutes = null;

    for (const med of withSchedule) {
      const minutes = med.scheduled.getHours() * 60 + med.scheduled.getMinutes();
      const diff = minutes - nowMinutes;
      if (diff >= 0) {
        nextMedication = med;
        upcomingInMinutes = diff;
        break;
      }
    }

    const uniqueTimes = new Set(
      withSchedule.map(item =>
        item.scheduled.toLocaleTimeString('en-IN', {hour: '2-digit', minute: '2-digit'}),
      ),
    );

    const instructionsCount = withSchedule.filter(item => !!item.instructions).length;

    return {
      list: withSchedule,
      ordered: withSchedule,
      nextMedication,
      upcomingInMinutes,
      total: withSchedule.length,
      uniqueTimes: uniqueTimes.size,
      instructionsCount,
    };
  }, [medications]);

  const nextMedication = stats.nextMedication;

  const nextDoseLabel = useMemo(() => {
    if (!nextMedication) {
      return 'All caught up';
    }
    return formatTime(nextMedication.scheduled || nextMedication.scheduleTime);
  }, [nextMedication]);

  const timeUntilNext = useMemo(() => {
    if (stats.upcomingInMinutes === null || stats.upcomingInMinutes === undefined) {
      return '';
    }
    if (stats.upcomingInMinutes === 0) {
      return 'Time to take it now';
    }
    if (stats.upcomingInMinutes < 60) {
      return `${stats.upcomingInMinutes} minutes remaining`;
    }
    const hours = Math.floor(stats.upcomingInMinutes / 60);
    const minutes = stats.upcomingInMinutes % 60;
    if (!minutes) {
      return `${hours} hour${hours > 1 ? 's' : ''} remaining`;
    }
    return `${hours}h ${minutes}m remaining`;
  }, [stats.upcomingInMinutes]);

  const todaysDate = useMemo(() => formatDate(new Date()), []);

  const handleLogout = useCallback(() => {
    dispatch(logout());
  }, [dispatch]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => setMenuVisible(prev => !prev)}
          hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}
          activeOpacity={0.7}>
          <Text style={styles.headerIconText}>...</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => setMenuVisible(false));
    return unsubscribe;
  }, [navigation]);

  const sortedMedications = useMemo(() => {
    if (!Array.isArray(stats.ordered) || stats.ordered.length === 0) {
      return [];
    }
    return [...stats.ordered];
  }, [stats.ordered]);

  const sanitizeMedication = useCallback(med => {
    if (!med) {
      return null;
    }
    const {scheduled, ...rest} = med;
    const payload = {
      ...rest,
      scheduleTime: rest.scheduleTime,
    };

    if (payload.lastTakenAt instanceof Date) {
      payload.lastTakenAt = payload.lastTakenAt.toISOString();
    }

    if (payload.startDate instanceof Date) {
      payload.startDate = payload.startDate.toISOString();
    }

    return payload;
  }, []);

  const handleOpenReminder = useCallback(
    (medicationOverride, options = {}) => {
      const target =
        medicationOverride ||
        nextMedication ||
        (sortedMedications.length > 0 ? sortedMedications[0] : null);

      const payload = sanitizeMedication(target);

      if (payload) {
        navigation.navigate('Reminder', {medication: payload, ...options});
      } else {
        navigation.navigate('Reminder', options);
      }
    },
    [navigation, nextMedication, sanitizeMedication, sortedMedications],
  );

  const handleViewAll = useCallback(() => {
    handleOpenReminder();
  }, [handleOpenReminder]);

  const handleOpenMic = useCallback(() => {
    handleOpenReminder(undefined, {autoListen: true});
  }, [handleOpenReminder]);

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.hero}>
          <Text style={styles.heroGreeting}>{greeting}, {user?.name || 'Friend'}</Text>
          <Text style={styles.heroDate}>{todaysDate}</Text>
          <Text style={styles.heroSubtext}>Here is your medicine plan for today.</Text>
        </View>

        <View style={styles.content}>
          <Card style={styles.nextCard}>
            <View style={styles.nextCardHeader}>
              <Text style={styles.nextCardTitle}>Next medication</Text>
              <TouchableOpacity
                onPress={() => handleOpenReminder(nextMedication)}
                activeOpacity={0.8}>
                <Text style={styles.viewLink}>See schedule</Text>
              </TouchableOpacity>
            </View>
            {nextMedication ? (
              <View style={styles.nextCardBody}>
                <PillImage imageUri={nextMedication.imageUrl} size="medium" />
                <View style={styles.nextInfo}>
                  <Text style={styles.nextName}>{nextMedication.name}</Text>
                  <Text style={styles.nextDosage}>{nextMedication.dosage}</Text>
                  {nextMedication.frequency ? (
                    <Text style={styles.nextFrequency}>
                      {formatFrequencyLabel(nextMedication.frequency, nextMedication.daysOfWeek)}
                    </Text>
                  ) : null}
                  <View style={styles.nextTimeRow}>
                    <Text style={styles.nextTime}>{nextDoseLabel}</Text>
                    <Text style={styles.nextCountdown}>{timeUntilNext}</Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.nextEmpty}>
                <Text style={styles.nextEmptyText}>
                  No more medications for today. Great job staying on track!
                </Text>
                <Button
                  title="Refresh"
                  variant="secondary"
                  onPress={onRefresh}
                  style={styles.refreshButton}
                />
              </View>
            )}
          </Card>

          <View style={styles.statRow}>
            <View style={[styles.statCard, styles.statPrimary]}>
              <Text style={styles.statLabel}>Medications today</Text>
              <Text style={styles.statValue}>{stats.total}</Text>
            </View>
            <View style={[styles.statCard, styles.statSecondary]}>
              <Text style={styles.statLabel}>Times scheduled</Text>
              <Text style={styles.statValue}>{stats.uniqueTimes}</Text>
            </View>
            <View style={[styles.statCard, styles.statTertiary]}>
              <Text style={styles.statLabel}>With instructions</Text>
              <Text style={styles.statValue}>{stats.instructionsCount}</Text>
            </View>
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              activeOpacity={0.85}
              onPress={() => handleOpenReminder()}>
              <Text style={styles.quickIcon}>Reminder</Text>
              <Text style={styles.quickTitle}>View reminders</Text>
              <Text style={styles.quickSubtext}>See the full day plan</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              activeOpacity={0.85}
              onPress={onRefresh}>
              <Text style={styles.quickIcon}>Refresh</Text>
              <Text style={styles.quickTitle}>Refresh</Text>
              <Text style={styles.quickSubtext}>Download latest updates</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's medications</Text>
            <TouchableOpacity onPress={handleViewAll} activeOpacity={0.7}>
              <Text style={styles.sectionLink}>See reminders</Text>
            </TouchableOpacity>
          </View>

          {sortedMedications.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No reminders yet</Text>
              <Text style={styles.emptySubtext}>
                Your caregiver will add medications for you. Pull to refresh to check again.
              </Text>
            </Card>
          ) : (
            sortedMedications.map(med => (
              <Card
                key={med._id}
                style={styles.medicationCard}
                onPress={() => handleOpenReminder(med)}>
                <View style={styles.medicationTopRow}>
                  <Text style={styles.medicationTime}>
                    {formatTime(med.scheduled || med.scheduleTime)}
                  </Text>
                  {med.frequency ? (
                    <Text style={styles.medicationFrequency}>
                      {formatFrequencyLabel(med.frequency, med.daysOfWeek)}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.medicationBody}>
                  <PillImage imageUri={med.imageUrl} size="small" />
                  <View style={styles.medicationInfo}>
                    <Text style={styles.medicationName}>{med.name}</Text>
                    <Text style={styles.medicationDosage}>{med.dosage}</Text>
                    {med.startDate ? (
                      <Text style={styles.medicationStart}>Starts {formatDate(med.startDate)}</Text>
                    ) : null}
                    {med.instructions ? (
                      <Text style={styles.medicationInstructions}>{med.instructions}</Text>
                    ) : null}
                  </View>
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.micButton}
        onPress={handleOpenMic}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel="Talk to AI">
        <Text style={styles.micIcon}>Mic</Text>
        <Text style={styles.micText}>Talk to Shayak</Text>
      </TouchableOpacity>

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
                Alert.alert('Coming soon', 'Profile & settings will be available shortly.');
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
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: SIZES.padding * 6,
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
  },
  heroGreeting: {
    fontSize: SIZES.h1,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroDate: {
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 8,
  },
  heroSubtext: {
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 12,
    lineHeight: 22,
  },
  content: {
    padding: SIZES.padding,
  },
  nextCard: {
    borderRadius: SIZES.borderRadius * 1.5,
    marginBottom: SIZES.padding,
  },
  nextCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  nextCardTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  viewLink: {
    color: COLORS.primary,
    fontSize: SIZES.small,
    fontWeight: '600',
  },
  nextCardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  nextInfo: {
    flex: 1,
  },
  nextName: {
    fontSize: SIZES.h2,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  nextDosage: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  nextFrequency: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  nextTimeRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextTime: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.primary,
  },
  nextCountdown: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
  },
  nextEmpty: {
    alignItems: 'center',
  },
  nextEmptyText: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  refreshButton: {
    marginTop: SIZES.padding,
    width: '100%',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SIZES.padding,
  },
  statCard: {
    flex: 1,
    padding: SIZES.padding,
    borderRadius: SIZES.borderRadius * 1.4,
    marginHorizontal: 6,
    ...SHADOWS.small,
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
  quickActions: {
    flexDirection: 'row',
    marginTop: SIZES.padding * 1.5,
    gap: 12,
  },
  quickAction: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.borderRadius * 1.3,
    padding: SIZES.padding,
    ...SHADOWS.small,
  },
  quickIcon: {
    fontSize: SIZES.h2,
  },
  quickTitle: {
    fontSize: SIZES.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 10,
  },
  quickSubtext: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  micButton: {
    position: 'absolute',
    right: SIZES.padding * 1.5,
    bottom: SIZES.padding * 1.5,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.borderRadius * 2,
    paddingHorizontal: SIZES.padding * 1.3,
    paddingVertical: SIZES.padding * 0.9,
    ...SHADOWS.medium,
    alignItems: 'center',
  },
  micIcon: {
    fontSize: SIZES.small,
    fontWeight: '700',
    color: COLORS.white,
    textTransform: 'uppercase',
  },
  micText: {
    fontSize: SIZES.small,
    color: COLORS.white,
    marginTop: 4,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SIZES.padding * 2,
    marginBottom: SIZES.padding,
  },
  sectionTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionLink: {
    color: COLORS.primary,
    fontSize: SIZES.small,
    fontWeight: '600',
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
  emptyCard: {
    alignItems: 'center',
    paddingVertical: SIZES.padding * 1.5,
  },
  emptyTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySubtext: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  medicationCard: {
    marginBottom: 12,
  },
  medicationTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  medicationTime: {
    fontSize: SIZES.body,
    fontWeight: '700',
    color: COLORS.primary,
  },
  medicationFrequency: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
  },
  medicationBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  medicationInfo: {
    flex: 1,
  },
  medicationName: {
    fontSize: SIZES.h3,
    fontWeight: '700',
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
});

export default HomeScreen;
