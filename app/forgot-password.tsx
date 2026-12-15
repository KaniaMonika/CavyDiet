import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import PasswordInput from '../components/PasswordInput';
import { API_URL } from '../constants/api';
import { colors } from '../constants/styles';
import { useLanguageStore } from '../store/languageStore';
import {
  localizeAuthMessage,
  translations,
} from '../constants/translations';

type ResetStep = 'email' | 'reset';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<ResetStep>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];

  useEffect(() => {
    if (resendSeconds <= 0) return;

    const timer = setTimeout(() => {
      setResendSeconds((seconds) => seconds - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const requestResetCode = async (isResend = false) => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      Alert.alert(text.checkEmail, text.enterValidEmail);
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      const data: { message?: string } = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          localizeAuthMessage(
            data.message,
            language,
            text.requestResetFailed
          )
        );
      }

      setEmail(normalizedEmail);
      setMessage(
        localizeAuthMessage(
          data.message,
          language,
          text.passwordResetSent
        )
      );
      setStep('reset');
      setResendSeconds(60);

      if (isResend) {
        setCode('');
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : text.genericError;
      Alert.alert(
        text.unableSendResetCode,
        localizeAuthMessage(errorMessage, language, text.genericError)
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      Alert.alert(text.enterCode, text.resetCodeMustBeSixDigits);
      return;
    }

    if (!newPassword || !confirmPassword) {
      Alert.alert(text.missingInformation, text.enterAndConfirmPassword);
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(text.passwordsDoNotMatch, text.enterSamePasswordTwice);
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert(text.passwordTooShortTitle, text.useAtLeastSixCharacters);
      return;
    }

    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      Alert.alert(
        text.passwordTooWeakTitle,
        text.includeLetterAndNumber
      );
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          code: code.trim(),
          newPassword,
        }),
      });

      const data: { message?: string } = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          localizeAuthMessage(
            data.message,
            language,
            text.unableResetPassword
          )
        );
      }

      Alert.alert(
        text.passwordUpdated,
        text.canSignInWithNewPassword,
        [
          {
            text: text.goToLogin,
            onPress: () => router.replace('/login'),
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : text.genericError;
      Alert.alert(
        text.unableResetPassword,
        localizeAuthMessage(errorMessage, language, text.genericError)
      );
    } finally {
      setIsLoading(false);
    }
  };

  const useDifferentEmail = () => {
    setStep('email');
    setCode('');
    setNewPassword('');
    setConfirmPassword('');
    setMessage('');
    setResendSeconds(0);
  };

  return (
    <KeyboardAwareScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.content}
      enableOnAndroid
      extraScrollHeight={80}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.section}>
        <Pressable
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={text.backToLogin}
        >
          <Ionicons name="chevron-back" size={23} color="#29352D" />
        </Pressable>

        <Text style={styles.eyebrow}>{text.accountRecovery}</Text>
        <Text style={styles.title}>
          {step === 'email' ? text.forgotPassword : text.createNewPassword}
        </Text>
        <Text style={styles.subtitle}>
          {step === 'email'
            ? text.resetCodeEmailSubtitle
            : text.resetCodePasswordSubtitle}
        </Text>

        <View style={styles.card}>
          {step === 'email' ? (
            <>
              <Text style={styles.inputLabel}>{text.emailLabel}</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={20} color="#8A948D" />
                <TextInput
                  style={styles.input}
                  placeholder={text.emailPlaceholder}
                  placeholderTextColor="#A4ACA6"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  autoComplete="email"
                  editable={!isLoading}
                />
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                  isLoading && styles.buttonDisabled,
                ]}
                onPress={() => void requestResetCode()}
                disabled={isLoading}
                accessibilityRole="button"
              >
                <Text style={styles.primaryButtonText}>
                  {isLoading ? text.sendingCode : text.sendResetCode}
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.sentToText}>{text.resetInstructionsFor}</Text>
              <Text style={styles.emailText}>{email}</Text>
              <Text style={styles.noticeText}>{message}</Text>

              <Pressable
                style={styles.changeEmailButton}
                onPress={useDifferentEmail}
                disabled={isLoading}
              >
                <Text style={styles.secondaryLink}>{text.useDifferentEmail}</Text>
              </Pressable>

              <Text style={styles.inputLabel}>{text.resetCodeLabel}</Text>
              <View style={styles.inputContainer}>
                <Ionicons name="keypad-outline" size={20} color="#8A948D" />
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  placeholder="000000"
                  placeholderTextColor="#A4ACA6"
                  value={code}
                  onChangeText={(value) =>
                    setCode(value.replace(/\D/g, '').slice(0, 6))
                  }
                  keyboardType="number-pad"
                  maxLength={6}
                  autoComplete="one-time-code"
                  editable={!isLoading}
                />
              </View>

              <Text style={[styles.inputLabel, styles.passwordLabel]}>
                {text.passwordLabel}
              </Text>
              <PasswordInput
                icon="lock-closed-outline"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder={text.newPasswordMinimum}
                placeholderTextColor="#A4ACA6"
                autoComplete="new-password"
                editable={!isLoading}
              />

              <Text style={[styles.inputLabel, styles.passwordLabel]}>
                {text.confirmPasswordLabel}
              </Text>
              <PasswordInput
                icon="checkmark-circle-outline"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder={text.enterPasswordAgain}
                placeholderTextColor="#A4ACA6"
                autoComplete="new-password"
                editable={!isLoading}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                  isLoading && styles.buttonDisabled,
                ]}
                onPress={() => void resetPassword()}
                disabled={isLoading}
                accessibilityRole="button"
              >
                <Text style={styles.primaryButtonText}>
                  {isLoading ? text.updatingPassword : text.resetPassword}
                </Text>
              </Pressable>

              <View style={styles.resendRow}>
                <Text style={styles.resendPrompt}>{text.didntReceiveCode}</Text>
                <Pressable
                  onPress={() => void requestResetCode(true)}
                  disabled={isLoading || resendSeconds > 0}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.secondaryLink,
                      (isLoading || resendSeconds > 0) && styles.linkDisabled,
                    ]}
                  >
                    {resendSeconds > 0
                      ? `${text.resendIn} ${resendSeconds}s`
                      : text.resendCode}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>

        <Pressable
          style={styles.loginLink}
          onPress={() => router.replace('/login')}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryLink}>{text.backToLogin}</Text>
        </Pressable>
      </View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  section: {
    width: '100%',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  backButtonPressed: {
    opacity: 0.65,
  },
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginLeft: 12,
    marginBottom: 8,
  },
  title: {
    color: colors.textDark,
    fontSize: 27,
    fontWeight: '800',
    marginHorizontal: 12,
  },
  subtitle: {
    color: colors.textDark,
    fontSize: 15,
    lineHeight: 22,
    opacity: 0.68,
    marginHorizontal: 12,
    marginTop: 8,
    marginBottom: 22,
  },
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: 22,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  inputLabel: {
    color: '#4E5B53',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6F8F6',
    borderWidth: 1,
    borderColor: '#E4E9E5',
    borderRadius: 15,
    paddingHorizontal: 15,
  },
  input: {
    flex: 1,
    marginLeft: 11,
    fontSize: 15,
    color: '#29352D',
  },
  codeInput: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 6,
  },
  sentToText: {
    color: colors.textDark,
    fontSize: 13,
    opacity: 0.65,
  },
  emailText: {
    color: colors.textDark,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 3,
  },
  noticeText: {
    color: '#4E5B53',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  changeEmailButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 8,
  },
  secondaryLink: {
    color: colors.orange,
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  linkDisabled: {
    opacity: 0.5,
    textDecorationLine: 'none',
  },
  passwordLabel: {
    marginTop: 17,
  },
  primaryButton: {
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: colors.orange,
    marginTop: 22,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 18,
  },
  resendPrompt: {
    color: colors.textDark,
    fontSize: 13,
    opacity: 0.7,
  },
  loginLink: {
    alignSelf: 'center',
    padding: 14,
    marginTop: 10,
  },
});
