import React, {useState} from 'react';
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
import {signup} from '../../../store/reducers/authSlice';
import Button from '../../../components/Button';
import {COLORS, SIZES, SHADOWS} from '../../../constants/theme';
import {validateEmail, validatePassword} from '../../../utils/helpers';

const SignUpScreen = ({navigation}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [elderName, setElderName] = useState('');

  const dispatch = useDispatch();
  const {isLoading} = useSelector(state => state.auth);

  // -------- SAFE STRINGIFY FUNCTION (NEVER CRASHES) --------
  const safeString = input => {
    try {
      if (input === null || input === undefined) {
        return 'Unknown error';
      }

      if (typeof input === 'string') {
        return input;
      }

      if (typeof input === 'object') {
        return JSON.stringify(input);
      }

      return String(input);
    } catch {
      return 'Unknown error';
    }
  };

  const handleSignUp = async () => {
    if (!name || !email || !password || !confirmPassword || !elderName) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!validateEmail(email)) {
      Alert.alert('Error', 'Please enter a valid email');
      return;
    }

    if (!validatePassword(password)) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    try {
      const result = await dispatch(
        signup({
          name,
          email,
          password,
          elderName,
          role: 'caregiver',
        }),
      ).unwrap();

      const elderCode = result?.elderAccessCode || result?.user?.elderAccessCode;

      if (elderCode) {
        Alert.alert(
          'Account Created!',
          `Elder Login Code: ${elderCode}`,
          [{text: 'OK'}],
          {cancelable: false},
        );
      }

    } catch (err) {
      console.log('🔥 RAW ERROR:', err);

      let msg = 'Something went wrong';

      // ---- Extract safest possible string from error ----
      try {
        if (typeof err === 'string') {
          msg = err;
        } else if (err?.message) {
          msg = safeString(err.message);
        } else {
          msg = safeString(err);
        }
      } catch {
        msg = 'Unknown error';
      }

      msg = safeString(msg); // final protection

      Alert.alert('Signup Failed', msg);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.badgeRow}>
              <Text style={styles.badge}>Caregiver onboarding</Text>
              <Text style={styles.badgeSecondary}>Takes 2 minutes</Text>
            </View>
            <Text style={styles.heroTitle}>Create your caregiver space</Text>
            <Text style={styles.heroSubtitle}>
              Personalise support for {elderName ? elderName : 'your elder'} and receive a secure access code automatically after signup.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Account details</Text>
            <Text style={styles.cardSubtitle}>
              Use a reachable email address. We use it to sync reminders and share updates.
            </Text>

            <View style={styles.field}>
              <Text style={styles.label}>Your name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Asha Verma"
                value={name}
                onChangeText={setName}
                autoComplete="name"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={styles.input}
                placeholder="caregiver@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Elder's name</Text>
              <TextInput
                style={styles.input}
                placeholder="Who are you caring for?"
                value={elderName}
                onChangeText={setElderName}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Minimum 6 characters"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Confirm password</Text>
              <TextInput
                style={styles.input}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoComplete="password-new"
              />
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>What happens next?</Text>
              <Text style={styles.infoPoint}>• A unique 6-digit elder login code is generated instantly.</Text>
              <Text style={styles.infoPoint}>• Use the code on the elder app — no password required.</Text>
              <Text style={styles.infoPoint}>• Update details anytime from the caregiver dashboard.</Text>
            </View>

            <Button
              title="Create caregiver account"
              onPress={handleSignUp}
              loading={isLoading}
              style={styles.primaryButton}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account?</Text>
              <Button
                title="Login"
                onPress={() => navigation.navigate('Login')}
                variant="secondary"
                style={styles.secondaryButton}
              />

              <TouchableOpacity
                style={styles.elderLink}
                onPress={() => navigation.navigate('ElderLogin')}
                activeOpacity={0.7}>
                <Text style={styles.elderLinkText}>Use an elder access code instead</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SIZES.padding * 4,
  },
  hero: {
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: SIZES.padding * 2,
    paddingTop: SIZES.padding * 3,
    paddingBottom: SIZES.padding * 3,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginBottom: -SIZES.padding * 3,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: SIZES.small,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  badgeSecondary: {
    backgroundColor: 'rgba(80,200,120,0.28)',
    color: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: SIZES.small,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: SIZES.h1,
    fontWeight: 'bold',
    color: COLORS.white,
    marginBottom: 12,
  },
  heroSubtitle: {
    fontSize: SIZES.body,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 24,
  },
  card: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding * 4,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.borderRadius * 1.6,
    padding: SIZES.padding * 1.5,
    ...SHADOWS.large,
  },
  cardTitle: {
    fontSize: SIZES.h2,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: SIZES.padding * 1.5,
    lineHeight: 22,
  },
  field: {
    marginBottom: SIZES.padding,
  },
  label: {
    fontSize: SIZES.small,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: 'rgba(74,144,226,0.08)',
    borderRadius: SIZES.borderRadius,
    paddingHorizontal: SIZES.padding * 0.9,
    paddingVertical: 16,
    fontSize: SIZES.body,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: 'rgba(74,144,226,0.3)',
  },
  infoCard: {
    backgroundColor: COLORS.background,
    borderRadius: SIZES.borderRadius,
    padding: SIZES.padding,
    borderWidth: 1,
    borderColor: 'rgba(74,144,226,0.2)',
    marginBottom: SIZES.padding * 1.5,
  },
  infoTitle: {
    fontSize: SIZES.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  infoPoint: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    marginBottom: 4,
    lineHeight: 20,
  },
  primaryButton: {
    marginTop: SIZES.padding,
  },
  footer: {
    marginTop: SIZES.padding * 1.5,
    alignItems: 'center',
  },
  footerText: {
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  secondaryButton: {
    width: '100%',
  },
  elderLink: {
    marginTop: SIZES.padding,
  },
  elderLinkText: {
    color: COLORS.primary,
    fontSize: SIZES.small,
    fontWeight: '600',
  },
});

export default SignUpScreen;
