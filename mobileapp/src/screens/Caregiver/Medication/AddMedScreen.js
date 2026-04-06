import React, {useMemo, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
  Platform,
  Modal,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {launchImageLibrary} from 'react-native-image-picker';
import {addMedication} from '../../../store/reducers/medicationSlice';
import Button from '../../../components/Button';
import {COLORS, SIZES, SHADOWS} from '../../../constants/theme';
import DateTimePicker from '@react-native-community/datetimepicker';
import {formatDate} from '../../../utils/helpers';

const FREQUENCY_OPTIONS = [
  {label: 'Daily', value: 'daily'},
  {label: 'Specific days', value: 'weekly'},
  {label: 'As needed', value: 'as-needed'},
];

const DAYS_OF_WEEK = [
  {label: 'Sun', value: 0},
  {label: 'Mon', value: 1},
  {label: 'Tue', value: 2},
  {label: 'Wed', value: 3},
  {label: 'Thu', value: 4},
  {label: 'Fri', value: 5},
  {label: 'Sat', value: 6},
];

const AddMedScreen = ({navigation}) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [instructions, setInstructions] = useState('');
  const [sideEffects, setSideEffects] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [startDate, setStartDate] = useState(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [frequency, setFrequency] = useState('daily');
  const [selectedDays, setSelectedDays] = useState(new Set());
  
  const dispatch = useDispatch();
  const {user} = useSelector(state => state.auth);
  const {isLoading} = useSelector(state => state.medication);

  const formattedStartDate = useMemo(() => {
    return formatDate(startDate) || 'Select start date';
  }, [startDate]);

  const handleSelectImage = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
      },
      response => {
        if (response.didCancel) {
          console.log('User cancelled image picker');
        } else if (response.errorCode) {
          console.log('ImagePicker Error: ', response.errorMessage);
        } else if (response.assets && response.assets[0]) {
          setImageUri(response.assets[0].uri);
        }
      },
    );
  };

  const handleStartDateChange = (event, selectedDate) => {
    if (Platform.OS !== 'ios') {
      setShowStartDatePicker(false);
    }

    if (event?.type === 'dismissed') {
      return;
    }

    if (selectedDate) {
      setStartDate(selectedDate);
    }
  };

  const openStartDatePicker = () => {
    setShowStartDatePicker(true);
  };

  const handleFrequencyChange = value => {
    setFrequency(value);
    if (value === 'weekly') {
      setSelectedDays(prev => {
        if (prev.size > 0) {
          return new Set(prev);
        }
        const todayIndex = new Date().getDay();
        return new Set([todayIndex]);
      });
    } else {
      setSelectedDays(new Set());
    }
  };

  const toggleDay = dayIndex => {
    setSelectedDays(prev => {
      const next = new Set(prev);
      if (next.has(dayIndex)) {
        next.delete(dayIndex);
      } else {
        next.add(dayIndex);
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!name || !dosage || !scheduleTime) {
      Alert.alert('Error', 'Please fill in required fields');
      return;
    }

    // Validate time format (HH:MM)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    const trimmedTime = scheduleTime.trim();
    if (!timeRegex.test(trimmedTime)) {
      Alert.alert('Error', 'Please enter time in HH:MM format (e.g., 09:30)');
      return;
    }

    if (frequency === 'weekly' && selectedDays.size === 0) {
      Alert.alert('Select days', 'Choose at least one day of the week for this schedule.');
      return;
    }

    try {
      const normalizedStart = new Date(startDate || new Date());
      normalizedStart.setHours(0, 0, 0, 0);

      const daysOfWeek = frequency === 'weekly'
        ? Array.from(selectedDays).sort((a, b) => a - b)
        : [];

      const medicationData = {
        name,
        dosage,
        scheduleTime: trimmedTime,
        instructions,
        sideEffects,
        imageUrl: imageUri, // In production, upload to cloud storage first
        elderId: user.elderId,
        startDate: normalizedStart.toISOString(),
        frequency,
        daysOfWeek,
      };

      await dispatch(addMedication(medicationData)).unwrap();
      Alert.alert('Success', 'Medication added successfully');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>Add a medication</Text>
        <Text style={styles.heroSubtitle}>
          Capture the essentials so reminders stay accurate and easy for your elder.
        </Text>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Medication basics</Text>
        <Text style={styles.sectionCaption}>Give the medicine a friendly name and dosage.</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            Medication Name <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Morning Blood Pressure"
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            Dosage <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 100mg"
            value={dosage}
            onChangeText={setDosage}
          />
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Schedule</Text>
        <Text style={styles.sectionCaption}>Pick when the first reminder should start and the time of day.</Text>

        <TouchableOpacity style={styles.datePicker} activeOpacity={0.85} onPress={openStartDatePicker}>
          <Text style={styles.datePickerLabel}>Start date</Text>
          <Text style={styles.datePickerValue}>{formattedStartDate}</Text>
        </TouchableOpacity>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            Time of day <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="HH:MM (e.g., 09:30)"
            value={scheduleTime}
            onChangeText={setScheduleTime}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>Use 24-hour time so the elder sees a clear reminder.</Text>
        </View>

        <View style={styles.frequencyBlock}>
          <Text style={styles.label}>Repeat</Text>
          <View style={styles.frequencyRow}>
            {FREQUENCY_OPTIONS.map(option => {
              const isActive = frequency === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.frequencyChip, isActive && styles.frequencyChipActive]}
                  onPress={() => handleFrequencyChange(option.value)}
                  activeOpacity={0.8}>
                  <Text style={[styles.frequencyChipText, isActive && styles.frequencyChipTextActive]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {frequency === 'weekly' ? (
            <>
              <Text style={styles.hint}>Select the days when this reminder should appear.</Text>
              <View style={styles.daysRow}>
                {DAYS_OF_WEEK.map(day => {
                  const isSelected = selectedDays.has(day.value);
                  return (
                    <TouchableOpacity
                      key={day.value}
                      style={[styles.dayChip, isSelected && styles.dayChipSelected]}
                      onPress={() => toggleDay(day.value)}
                      activeOpacity={0.8}>
                      <Text style={[styles.dayChipText, isSelected && styles.dayChipTextSelected]}>{day.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : null}

          {frequency === 'as-needed' ? (
            <Text style={styles.hint}>As-needed medications stay available but do not trigger reminders.</Text>
          ) : null}
        </View>

        {showStartDatePicker && Platform.OS === 'android' ? (
          <DateTimePicker
            value={startDate || new Date()}
            mode="date"
            display="default"
            onChange={handleStartDateChange}
            minimumDate={new Date()}
          />
        ) : null}

        {Platform.OS === 'ios' ? (
          <Modal transparent visible={showStartDatePicker} animationType="slide">
            <View style={styles.modalBackdrop}>
              <View style={styles.modalContent}>
                <DateTimePicker
                  value={startDate || new Date()}
                  mode="date"
                  display="inline"
                  onChange={handleStartDateChange}
                  minimumDate={new Date()}
                />
                <Button
                  title="Done"
                  onPress={() => setShowStartDatePicker(false)}
                  style={styles.modalButton}
                />
              </View>
            </View>
          </Modal>
        ) : null}
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Optional notes</Text>
        <Text style={styles.sectionCaption}>Add context that will surface inside the elder experience.</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Instructions</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="e.g., Take with breakfast"
            value={instructions}
            onChangeText={setInstructions}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Side effects</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="e.g., May cause drowsiness"
            value={sideEffects}
            onChangeText={setSideEffects}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Pill image</Text>
          <TouchableOpacity
            style={styles.imageButton}
            onPress={handleSelectImage}
            activeOpacity={0.85}>
            <Text style={styles.imageButtonText}>
              {imageUri ? 'Change image' : 'Upload photo'}
            </Text>
          </TouchableOpacity>
          {imageUri ? (
            <Image source={{uri: imageUri}} style={styles.imagePreview} />
          ) : null}
        </View>
      </View>

      <Button
        title="Save medication"
        onPress={handleSubmit}
        loading={isLoading}
        style={styles.submitButton}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SIZES.padding * 2,
    paddingBottom: SIZES.padding * 4,
    gap: SIZES.padding * 1.5,
  },
  heroCard: {
    backgroundColor: COLORS.primary,
    padding: SIZES.padding * 2,
    borderRadius: SIZES.borderRadius * 1.5,
    ...SHADOWS.medium,
  },
  heroTitle: {
    fontSize: SIZES.h2,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroSubtitle: {
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 10,
    lineHeight: 20,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.borderRadius * 1.5,
    padding: SIZES.padding * 1.5,
    ...SHADOWS.small,
  },
  sectionTitle: {
    fontSize: SIZES.h3,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sectionCaption: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SIZES.padding,
    lineHeight: 18,
  },
  inputContainer: {
    marginBottom: SIZES.padding,
  },
  label: {
    fontSize: SIZES.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  required: {
    color: COLORS.error,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    fontSize: SIZES.body,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  datePicker: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    borderWidth: 1,
    borderColor: COLORS.gray,
    marginBottom: SIZES.padding,
  },
  datePickerLabel: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  datePickerValue: {
    fontSize: SIZES.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 6,
  },
  frequencyBlock: {
    marginTop: SIZES.padding * 0.5,
  },
  frequencyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  frequencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.gray,
    backgroundColor: COLORS.white,
    marginRight: 8,
    marginBottom: 8,
  },
  frequencyChipActive: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(74,144,226,0.12)',
  },
  frequencyChipText: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  frequencyChipTextActive: {
    color: COLORS.primary,
  },
  daysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SIZES.padding * 0.75,
  },
  dayChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.gray,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginBottom: 10,
  },
  dayChipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(74,144,226,0.12)',
  },
  dayChipText: {
    fontSize: SIZES.small,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  dayChipTextSelected: {
    color: COLORS.primary,
  },
  imageButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    alignItems: 'center',
  },
  imageButtonText: {
    fontSize: SIZES.body,
    color: COLORS.primary,
    fontWeight: '600',
  },
  imagePreview: {
    width: 200,
    height: 200,
    marginTop: 12,
    borderRadius: SIZES.borderRadius,
    alignSelf: 'center',
  },
  submitButton: {
    marginTop: SIZES.padding,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    padding: SIZES.padding,
    borderTopLeftRadius: SIZES.borderRadius * 1.5,
    borderTopRightRadius: SIZES.borderRadius * 1.5,
  },
  modalButton: {
    marginTop: SIZES.padding,
  },
});

export default AddMedScreen;
