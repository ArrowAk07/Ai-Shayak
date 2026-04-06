import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {elderLogin} from '../../store/reducers/authSlice'; // Import the new action
import Button from '../../components/Button'; // Assuming path is correct
import {COLORS, SIZES} from '../../constants/theme';

const ElderLoginScreen = ({navigation}) => {
  const [accessCode, setAccessCode] = useState('');
  const dispatch = useDispatch();
  const {isLoading} = useSelector(state => state.auth);

  const handleLogin = async () => {
    const code = accessCode.trim();

    if (code.length !== 6) {
      Alert.alert('Error', 'Please enter a valid 6-digit code');
      return;
    }

    try {
      await dispatch(elderLogin(code)).unwrap();
      // Navigation will handle itself via isAuthenticated state change
    } catch (err) {
      const message =
        typeof err === 'string'
          ? err
          : err?.message || 'Invalid Access Code';
      Alert.alert('Login Failed', message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.icon}>👴👵</Text>
          <Text style={styles.title}>Elder Login</Text>
          <Text style={styles.subtitle}>Enter the code given by your caregiver</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Access Code</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 582910"
              value={accessCode}
              onChangeText={setAccessCode}
              keyboardType="number-pad"
              maxLength={6}
              textAlign="center"
            />
          </View>

          <Button
            title="Enter App"
            onPress={handleLogin}
            loading={isLoading}
            style={styles.button}
          />

          <Button
            title="Go Back"
            onPress={() => navigation.goBack()}
            variant="text"
            style={styles.backButton}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
  },
  content: {
    padding: SIZES.padding * 2,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  icon: {
    fontSize: 60,
    marginBottom: 10,
  },
  title: {
    fontSize: SIZES.h1,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: SIZES.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: 5,
  },
  button: {
    marginTop: 10,
    height: 55,
  },
  backButton: {
    marginTop: 20,
  },
});

export default ElderLoginScreen;