import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import { API_URL } from '../constants/api';
import { colors } from '../constants/styles';
import { useLanguageStore } from '../store/languageStore';
import {
  localizeAuthMessage,
  translations,
} from '../constants/translations';

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams<{
    email?: string | string[];
    emailSent?: string | string[];
  }>();
  const email = Array.isArray(params.email)
    ? params.email[0] ?? ''
    : params.email ?? '';
  const emailSent = Array.isArray(params.emailSent)
    ? params.emailSent[0]
    : params.emailSent;
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];
  const [code, setCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (emailSent === '0') {
      setStatusMessage(text.accountCreatedEmailFailed);
    }
  }, [emailSent, text.accountCreatedEmailFailed]);

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      setStatusMessage(text.verifyCodePrompt);
      return;
    }

    setIsVerifying(true);
    setStatusMessage('');

    try {
      const response = await fetch(API_URL + '/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: code.trim() }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage(
          localizeAuthMessage(
            data.message,
            language,
            text.verifyEmailFailed
          )
        );
        return;
      }

      alert(text.emailVerified);
      router.replace('/login');
    } catch {
      setStatusMessage(text.cannotConnectTryAgain);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setStatusMessage(text.emailMissing);
      return;
    }

    setIsResending(true);
    setStatusMessage('');

    try {
      const response = await fetch(API_URL + '/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage(
          localizeAuthMessage(
            data.message,
            language,
            text.resendCodeFailed
          )
        );
        return;
      }

      setStatusMessage(text.verificationCodeSent);
    } catch {
      setStatusMessage(text.cannotConnectTryAgain);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContainer}
      enableOnAndroid
      extraScrollHeight={80}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.section}>
        <Text style={styles.pageSubtitle}>{text.oneLastStep}</Text>
        <Text style={styles.title}>{text.verifyEmail}</Text>

        <View style={styles.card}>
          <View style={styles.iconContainer}>
            <Ionicons name="mail-outline" size={28} color={colors.orange} />
          </View>

          <Text style={styles.description}>
            {text.verifyCodeDescription}
          </Text>
          <Text style={styles.email}>{email || text.yourEmailAddress}</Text>

          <TextInput
            style={styles.codeInput}
            value={code}
            onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            placeholderTextColor="#A4ACA6"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={6}
            autoFocus
            accessibilityLabel={text.verificationCodeAccessibility}
          />

          {statusMessage ? (
            <Text style={styles.statusMessage}>{statusMessage}</Text>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
              isVerifying && styles.buttonDisabled,
            ]}
            onPress={handleVerify}
            disabled={isVerifying}
          >
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>
              {isVerifying ? text.verifying : text.verifyButton}
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={handleResend}
            disabled={isResending}
          >
            <Text style={styles.secondaryButtonText}>
              {isResending ? text.sending : text.resendCode}
            </Text>
          </Pressable>

          <Pressable onPress={() => router.replace('/register')}>
            <Text style={styles.backLink}>{text.backToRegistration}</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 30,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  section: {
    width: '100%',
  },
  pageSubtitle: {
    width: '100%',
    color: colors.textDark,
    fontSize: 18,
    fontWeight: '600',
    paddingLeft: 12,
    marginBottom: 20,
  },
  title: {
    color: colors.textDark,
    fontSize: 24,
    fontWeight: 'bold',
    marginLeft: 12,
    marginBottom: 12,
  },
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  iconContainer: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF4E8',
    marginBottom: 16,
  },
  description: {
    color: '#4E5B53',
    fontSize: 15,
    textAlign: 'center',
  },
  email: {
    color: colors.textDark,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  codeInput: {
    width: '100%',
    minHeight: 58,
    backgroundColor: '#F6F8F6',
    borderWidth: 1,
    borderColor: '#E4E9E5',
    borderRadius: 15,
    paddingHorizontal: 16,
    color: '#29352D',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 8,
    textAlign: 'center',
    marginBottom: 14,
  },
  statusMessage: {
    color: '#8B3D25',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 14,
  },
  button: {
    minHeight: 54,
    width: '100%',
    backgroundColor: colors.orange,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 4,
  },
  buttonPressed: {
    opacity: 0.86,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    paddingVertical: 16,
  },
  secondaryButtonText: {
    color: colors.orange,
    fontSize: 15,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  backLink: {
    color: '#4E5B53',
    fontSize: 14,
    marginTop: 4,
  },
});
