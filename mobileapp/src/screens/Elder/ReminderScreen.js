import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Platform,
  PermissionsAndroid,
  TextInput,
  KeyboardAvoidingView,
  ScrollView,
  NativeModules,
} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import Tts from 'react-native-tts';
import Button from '../../components/Button';
import PillImage from '../../components/PillImage';
import {COLORS, SIZES} from '../../constants/theme';
import api from '../../api/api';
import {upsertMedication} from '../../store/reducers/medicationSlice';

const VoiceModule = NativeModules?.Voice;
if (VoiceModule && !VoiceModule.addListener) {
  VoiceModule.addListener = () => ({remove: () => {}});
}
if (VoiceModule && !VoiceModule.removeListeners) {
  VoiceModule.removeListeners = () => {};
}

const VoiceImport = require('@react-native-community/voice');
const Voice = VoiceImport.default || VoiceImport;

const ReminderScreen = ({route, navigation}) => {
  const {medication, autoListen} = route.params || {};
  const [isListening, setIsListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [manualInput, setManualInput] = useState(''); // For typing fallback
  
  const dispatch = useDispatch();
  const {user} = useSelector(state => state.auth);
  const [voiceError, setVoiceError] = useState('');
  const autoStartRef = useRef(false);
  const trimmedManualInput = manualInput.trim();
  const medicationId = medication?._id;
  const elderId = user?.elderId;
  const hasMedication = Boolean(medicationId);

  const requestMicrophonePermission = useCallback(async () => {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      const permission = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone Access Needed',
          message: 'AI-Sahayak needs the microphone so you can speak with the assistant.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
          buttonNeutral: 'Ask Me Later',
        },
      );

      if (permission === PermissionsAndroid.RESULTS.GRANTED) {
        return true;
      }

      setVoiceError('🎙️ Microphone permission is required to talk with the assistant.');
      return false;
    } catch (err) {
      console.error('Microphone permission error:', err);
      setVoiceError('🎙️ Microphone permission request failed.');
      return false;
    }
  }, []);

  // --- TTS Setup ---
  const speak = useCallback(async message => {
    if (!message) return;
    try {
      await Tts.stop();
      Tts.speak(message);
    } catch (err) {
      console.error('TTS error:', err);
    }
  }, []);

  // --- MAIN LOGIC: Send Text/Voice to Backend ---
  const handleCommand = useCallback(
    async (textInput) => {
      const finalTextRaw = textInput || voiceResult;
      const finalText = finalTextRaw?.trim();
      
      if (!finalText || !elderId) {
        console.log('Missing data:', {text: finalText, medId: medicationId, elderId});
        return;
      }

      setVoiceError('');
      setIsProcessing(true);
      
      try {
        console.log("Sending to AI:", finalText);
        
        // Call your Node.js -> Python Bridge
        const response = await api.post('/ai/process-command', {
          text: finalText,
          elderId,
          medicationId: medicationId || null,
        });

        const {intent, message, medication: updatedMedication} = response.data || {};

        if (updatedMedication?._id) {
          dispatch(upsertMedication(updatedMedication));
        }
        
        // Speak response
        await speak(message);

        // Handle UI Actions based on Intent
        if (intent === 'taken') {
          Alert.alert('Great!', message, [
            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
        } else if (intent === 'refused' || intent === 'missed') {
          Alert.alert('Noted', message, [
            { text: 'OK', onPress: () => navigation.goBack() },
          ]);
        }

      } catch (err) {
        console.error('Command error:', err);
        Alert.alert('Connection Error', 'Could not reach the AI Brain.');
      } finally {
        setIsProcessing(false);
        setManualInput(''); // Clear input
      }
    },
    [dispatch, elderId, medicationId, navigation, speak, voiceResult],
  );

  // --- VOICE HANDLERS ---
  useEffect(() => {
    const onSpeechResults = (e) => {
      if (e.value && e.value.length > 0) {
        const text = e.value[0];
        setVoiceResult(text);
        handleCommand(text);
        Voice.stop().catch(() => {});
        setIsListening(false);
      }
    };

    const onSpeechError = (e) => {
      console.log("Speech Error:", e);
      Voice.stop().catch(() => {});
      setIsListening(false);
      setVoiceError("⚠️ Mic failed. Please Type below.");
    };

    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechError = onSpeechError;

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
      Tts.stop();
    };
  }, [handleCommand]);

  const startListening = useCallback(async () => {
    const hasPermission = await requestMicrophonePermission();
    if (!hasPermission) {
      return;
    }

    setVoiceError('');
    setVoiceResult('');
    try {
      await Voice.start('en-US');
      setIsListening(true);
    } catch (e) {
      console.error('Voice start error:', e);
      setVoiceError('⚠️ Unable to access the microphone right now.');
      setIsListening(false);
    }
  }, [requestMicrophonePermission]);

  const stopListening = useCallback(async () => {
    try {
      await Voice.stop();
      setIsListening(false);
    } catch (e) {
      console.error('Voice stop error:', e);
    }
  }, []);

  useEffect(() => {
    if (!autoListen || autoStartRef.current || isListening) {
      return;
    }

    autoStartRef.current = true;
    const timer = setTimeout(() => {
      startListening();
    }, 400);

    return () => clearTimeout(timer);
  }, [autoListen, isListening, startListening]);

  return (
    <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}>
      
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.question}>
          {hasMedication ? 'Did you take your medicine?' : 'Hi there, I am listening.'}
        </Text>

        {hasMedication ? (
          <>
            <PillImage imageUri={medication.imageUrl} size="large" style={styles.pillImage} />

            <View style={styles.medicationInfo}>
              <Text style={styles.medicationName}>{medication.name}</Text>
              <Text style={styles.dosage}>{medication.dosage}</Text>
            </View>
          </>
        ) : null}

        {/* VOICE SECTION */}
        <View style={styles.voiceSection}>
          <TouchableOpacity
            style={[
              styles.voiceButton,
              isListening && styles.voiceButtonActive,
              isProcessing && styles.voiceButtonDisabled,
            ]}
            onPress={isListening ? stopListening : startListening}
            disabled={isProcessing}>
            <Text style={styles.voiceButtonText}>
              {isProcessing ? 'Thinking...' : isListening ? 'Listening...' : '🎤 Tap to Speak'}
            </Text>
          </TouchableOpacity>
          
          {voiceResult ? <Text style={styles.voiceResult}>"{voiceResult}"</Text> : null}
          {voiceError ? <Text style={styles.voiceError}>{voiceError}</Text> : null}
        </View>

        {/* --- FALLBACK TYPING SECTION --- */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder={hasMedication ? "Or type 'Yes' / 'No' here..." : 'Type your question here...'}
            placeholderTextColor={COLORS.textSecondary}
            value={manualInput}
            onChangeText={setManualInput}
            editable={!isProcessing}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (isProcessing || !trimmedManualInput) && styles.sendButtonDisabled,
            ]}
            onPress={() => handleCommand(trimmedManualInput)}
            disabled={isProcessing || !trimmedManualInput}>
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>

        {/* MANUAL BUTTONS */}
        {hasMedication ? (
          <View style={styles.buttonContainer}>
            <Button
              title="Yes, Taken"
              onPress={() => handleCommand('Yes I took it')}
              variant="success"
              style={styles.button}
              disabled={isProcessing}
            />
            <Button
              title="Not Yet"
              onPress={() => handleCommand('No, I have not taken it yet')}
              variant="secondary"
              style={styles.button}
              disabled={isProcessing}
            />
          </View>
        ) : (
          <Text style={styles.freePrompt}>Ask anything about your medicines or health.</Text>
        )}

      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    padding: SIZES.padding * 2,
    alignItems: 'center',
  },
  question: {
    fontSize: SIZES.h2,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 10
  },
  pillImage: {
    marginVertical: 10,
  },
  medicationInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  medicationName: {
    fontSize: SIZES.h1,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  dosage: {
    fontSize: SIZES.h3,
    color: COLORS.textSecondary,
  },
  voiceSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 20,
  },
  voiceButton: {
    backgroundColor: COLORS.primary,
    width: 200,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 30,
    elevation: 5
  },
  voiceButtonActive: {
    backgroundColor: COLORS.error,
  },
  voiceButtonDisabled: {
    opacity: 0.7,
    backgroundColor: 'gray'
  },
  voiceButtonText: {
    fontSize: 18,
    color: COLORS.white,
    fontWeight: 'bold',
  },
  voiceResult: {
    marginTop: 10,
    fontStyle: 'italic',
    color: '#333'
  },
  voiceError: {
    marginTop: 5,
    color: 'red',
    fontWeight: 'bold'
  },
  // --- Input Styles ---
  inputContainer: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 20,
    height: 50
  },
  input: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginRight: 10
  },
  sendButton: {
    backgroundColor: '#333',
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 8
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendButtonText: {
    color: 'white',
    fontWeight: 'bold'
  },
  // ----------------
  freePrompt: {
    marginTop: 12,
    fontSize: SIZES.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  // ----------------
  buttonContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10
  },
  button: {
    flex: 1,
    marginHorizontal: 5
  },
  errorText: {
    fontSize: 18,
    color: 'red',
    textAlign: 'center',
    marginTop: 50
  }
});

export default ReminderScreen;