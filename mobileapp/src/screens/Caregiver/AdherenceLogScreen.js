import React, {useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  FlatList,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {fetchAdherenceLog} from '../../store/reducers/adherenceSlice';
import Card from '../../components/Card';
import {COLORS, SIZES} from '../../constants/theme';
import {formatDateTime} from '../../utils/helpers';

const AdherenceLogScreen = () => {
  const dispatch = useDispatch();
  const {user} = useSelector(state => state.auth);
  const {logs, isLoading} = useSelector(state => state.adherence);
  const [refreshing, setRefreshing] = React.useState(false);

  useEffect(() => {
    loadAdherenceLog();
  }, []);

  const loadAdherenceLog = () => {
    if (user?.elderId) {
      dispatch(fetchAdherenceLog(user.elderId));
    }
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    loadAdherenceLog();
    setRefreshing(false);
  }, []);

  const getStatusColor = status => {
    switch (status) {
      case 'taken':
        return COLORS.success;
      case 'missed':
        return COLORS.error;
      default:
        return COLORS.gray;
    }
  };

  const getStatusText = status => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const renderLogItem = ({item}) => (
    <Card style={styles.logCard}>
      <View style={styles.logHeader}>
        <View style={styles.logInfo}>
          <Text style={styles.medicationName}>{item.medicationName}</Text>
          <Text style={styles.dateTime}>{formatDateTime(item.timestamp)}</Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            {backgroundColor: getStatusColor(item.status)},
          ]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>
      {item.dosage && (
        <Text style={styles.dosage}>Dosage: {item.dosage}</Text>
      )}
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Adherence History</Text>
        <Text style={styles.subtitle}>
          Tracking for: {user?.elderName}
        </Text>
      </View>

      {logs.length === 0 ? (
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.emptyContainer}>
          <Card>
            <Text style={styles.emptyText}>
              No adherence data yet. Logs will appear here as the elder takes medications.
            </Text>
          </Card>
        </ScrollView>
      ) : (
        <FlatList
          data={logs}
          renderItem={renderLogItem}
          keyExtractor={item => item._id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
    padding: SIZES.padding * 2,
  },
  title: {
    fontSize: SIZES.h2,
    fontWeight: 'bold',
    color: COLORS.white,
  },
  subtitle: {
    fontSize: SIZES.body,
    color: COLORS.white,
    marginTop: 4,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SIZES.padding,
  },
  emptyText: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  listContent: {
    padding: SIZES.padding,
  },
  logCard: {
    marginBottom: 12,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logInfo: {
    flex: 1,
  },
  medicationName: {
    fontSize: SIZES.h4,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  dateTime: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
  },
  dosage: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: COLORS.white,
    fontWeight: 'bold',
    fontSize: SIZES.small,
  },
});

export default AdherenceLogScreen;
