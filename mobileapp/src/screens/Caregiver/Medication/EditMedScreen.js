import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {launchImageLibrary} from 'react-native-image-picker';
import {updateMedication} from '../../../store/reducers/medicationSlice';
import Button from '../../../components/Button';
import {COLORS, SIZES} from '../../../constants/theme';

const EditMedScreen = ({navigation, route}) => {
  const {medication} = route.params;
  const [name, setName] = useState(medication.name);
  const [dosage, setDosage] = useState(medication.dosage);
  const [scheduleTime, setScheduleTime] = useState(medication.scheduleTime);
  const [instructions, setInstructions] = useState(medication.instructions || '');
  const [sideEffects, setSideEffects] = useState(medication.sideEffects || '');
  const [imageUri, setImageUri] = useState(medication.imageUrl);
  
  const dispatch = useDispatch();
  const {isLoading} = useSelector(state => state.medication);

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

  const handleSubmit = async () => {
    if (!name || !dosage || !scheduleTime) {
      Alert.alert('Error', 'Please fill in required fields');
      return;
    }

    // Validate time format (HH:MM)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(scheduleTime)) {
      Alert.alert('Error', 'Please enter time in HH:MM format (e.g., 09:30)');
      return;
    }

    try {
      const medicationData = {
        name,
        dosage,
        scheduleTime,
        instructions,
        sideEffects,
        imageUrl: imageUri,
      };

      await dispatch(
        updateMedication({id: medication._id, data: medicationData}),
      ).unwrap();
      Alert.alert('Success', 'Medication updated successfully');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            Medication Name <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Aspirin"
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

        <View style={styles.inputContainer}>
          <Text style={styles.label}>
            Schedule Time <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="HH:MM (e.g., 09:30)"
            value={scheduleTime}
            onChangeText={setScheduleTime}
            keyboardType="numeric"
          />
          <Text style={styles.hint}>Enter time in 24-hour format</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Instructions</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="e.g., Take with food"
            value={instructions}
            onChangeText={setInstructions}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Side Effects</Text>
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
          <Text style={styles.label}>Pill Image</Text>
          <TouchableOpacity
            style={styles.imageButton}
            onPress={handleSelectImage}>
            <Text style={styles.imageButtonText}>Change Image</Text>
          </TouchableOpacity>
          {imageUri && (
            <Image source={{uri: imageUri}} style={styles.imagePreview} />
          )}
        </View>

        <Button
          title="Update Medication"
          onPress={handleSubmit}
          loading={isLoading}
          style={styles.submitButton}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  form: {
    padding: SIZES.padding * 2,
  },
  inputContainer: {
    marginBottom: 20,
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
    height: 80,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  imageButton: {
    backgroundColor: COLORS.lightGray,
    borderWidth: 1,
    borderColor: COLORS.gray,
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
    marginTop: 20,
  },
});

export default EditMedScreen;
