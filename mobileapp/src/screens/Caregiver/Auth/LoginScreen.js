import React, {useMemo, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {login} from '../../../store/reducers/authSlice';
import Button from '../../../components/Button';
import {COLORS, SIZES, SHADOWS} from '../../../constants/theme';
import {validateEmail} from '../../../utils/helpers';

const LoginScreen = ({navigation}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const {isLoading, error} = useSelector(state => state.auth);

  const authError = useMemo(() => {
    if (!error) {
      return '';
    }
    if (typeof error === 'string') {
      return error;
    }
    return 'Unable to login right now. Please try again.';
  }, [error]);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert('Error', 'Please enter a valid email');
      return;
    }

    try {
      await dispatch(login({email, password})).unwrap();
    } catch (err) {
      Alert.alert('Login Failed', err);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>Welcome back</Text>
          <Text style={styles.heroSubtitle}>
            Sign in to review your elders, manage reminders, and stay on top of care.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Caregiver Login</Text>
          <Text style={styles.cardSubtitle}>Enter the credentials you used while creating your caregiver account.</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="caregiver@example.com"
              placeholderTextColor={COLORS.textDisabled}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
          </View>

          <View style={styles.inputGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity
                onPress={() => setShowPassword(prev => !prev)}
                activeOpacity={0.7}>
                <Text style={styles.togglePassword}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor={COLORS.textDisabled}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="password"
            />
          </View>

          {authError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{authError}</Text>
            </View>
          ) : null}

          <Button
            title="Login"
            onPress={handleLogin}
            loading={isLoading}
            style={styles.primaryButton}
          />

          <View style={styles.helperRow}>
            <Text style={styles.helperText}>Need an elder login? Share the code from your dashboard once you sign in.</Text>
          </View>
        </View>

        <View style={styles.bottomSection}>
          <Text style={styles.bottomPrompt}>New to AI Sahayak?</Text>
          <Button
            title="Create caregiver account"
            onPress={() => navigation.navigate('SignUp')}
            variant="secondary"
            style={styles.secondaryButton}
          />
          <Text style={styles.bottomPrompt}>Elder wants to sign in?</Text>
          <Button
            title="Go to elder login"
            onPress={() => navigation.navigate('ElderLogin')}
            variant="danger"
            style={[styles.secondaryButton, styles.elderButton]}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SIZES.padding * 2,
    paddingTop: SIZES.padding * 3,
    paddingBottom: SIZES.padding * 4,
  },
  heroSection: {
    backgroundColor: COLORS.primary,
    padding: SIZES.padding * 2,
    borderRadius: SIZES.borderRadius * 1.5,
    marginBottom: SIZES.padding * 2,
    ...SHADOWS.small,
  },
  heroTitle: {
    fontSize: SIZES.h1,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroSubtitle: {
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 10,
    lineHeight: 24,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.borderRadius * 1.5,
    padding: SIZES.padding * 1.5,
    marginBottom: SIZES.padding * 2,
    ...SHADOWS.small,
  },
  cardTitle: {
    fontSize: SIZES.h2,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginTop: 8,
    lineHeight: 22,
    marginBottom: SIZES.padding,
  },
  inputGroup: {
    marginBottom: SIZES.padding,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: SIZES.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.gray,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    fontSize: SIZES.body,
    color: COLORS.textPrimary,
  },
  togglePassword: {
    fontSize: SIZES.small,
    color: COLORS.primary,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#FDECEF',
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    marginBottom: SIZES.padding,
  },
  errorText: {
    color: COLORS.error,
    fontSize: SIZES.small,
    lineHeight: 18,
  },
  primaryButton: {
    marginTop: SIZES.padding,
  },
  helperRow: {
    marginTop: SIZES.padding,
  },
  helperText: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  bottomSection: {
    alignItems: 'center',
  },
  bottomPrompt: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  secondaryButton: {
    width: '100%',
  },
  elderButton: {
    marginTop: SIZES.padding * 0.75,
  },
});

export default LoginScreen;
