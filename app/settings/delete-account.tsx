import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import PasswordInput from '../../components/PasswordInput';
import { API_URL } from '../../constants/api';
import { colors } from '../../constants/styles';
import { useAuthStore } from '../../store/authStore';
import { useHerdStore } from '../../store/herdStore';
import {
  localizeAuthMessage,
  translations,
} from '../../constants/translations';
import { useLanguageStore } from '../../store/languageStore';

export default function DeleteAccountScreen() {
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];
  const token = useAuthStore((state) => state.token);
  const logout = useAuthStore((state) => state.logout);
  const resetHerd = useHerdStore((state) => state.resetHerd);

  const [currentPassword, setCurrentPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const deleteAccount = async () => {
    if (!token) {
      Alert.alert(text.sessionExpiredTitle, text.loginAgainMessage);
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(`${API_URL}/auth/account`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword }),
      });

      const data: { message?: string } = await response
        .json()
        .catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || text.deleteAccountFallback);
      }

      logout();
      resetHerd();
      setCurrentPassword('');

      Alert.alert(
        text.deleteSuccessTitle,
        text.deleteSuccessMessage,
        [
          {
            text: text.doneButton,
            onPress: () => router.replace('/'),
          },
        ],
        { cancelable: false }
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : text.genericError;

      Alert.alert(
        text.deleteUnableTitle,
        localizeAuthMessage(
          message,
          language,
          text.deleteAccountFallback
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const confirmDeletion = () => {
    if (!currentPassword) {
      Alert.alert(
        text.deletePasswordRequiredTitle,
        text.deletePasswordRequiredMessage
      );
      return;
    }

    Alert.alert(
      text.deleteConfirmTitle,
      text.deleteConfirmMessage,
      [
        { text: text.cancelButton, style: 'cancel' },
        {
          text: text.settingsDeleteAccount,
          style: 'destructive',
          onPress: () => void deleteAccount(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel={text.goBackAccessibility}
          >
            <Ionicons name="chevron-back" size={24} color="#29352D" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>{text.settingsDeleteAccount}</Text>
            <Text style={styles.subtitle}>
              {text.deleteScreenSubtitle}
            </Text>
          </View>
        </View>

        <View style={styles.warningCard}>
          <View style={styles.warningIcon}>
            <Ionicons name="warning-outline" size={24} color="#B42318" />
          </View>
          <Text style={styles.warningTitle}>
            {text.deleteCannotUndoTitle}
          </Text>
          <Text style={styles.warningText}>
            {text.deleteWarningMessage}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          {text.deleteConfirmSection}
        </Text>
        <View style={styles.formCard}>
          <Text style={styles.inputLabel}>
            {text.currentPasswordLabel}
          </Text>
          <PasswordInput
            icon="lock-closed-outline"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            placeholder={text.deleteCurrentPasswordPlaceholder}
            placeholderTextColor="#A4ACA6"
            autoComplete="current-password"
            returnKeyType="done"
            editable={!isLoading}
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.deleteButton,
            pressed && !isLoading && styles.deleteButtonPressed,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={confirmDeletion}
          disabled={isLoading}
          accessibilityRole="button"
        >
          <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
          <Text style={styles.deleteButtonText}>
            {isLoading
              ? text.deleteAccountLoading
              : text.deleteAccountAction}
          </Text>
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={isLoading}
          accessibilityRole="button"
        >
          <Text style={styles.cancelButtonText}>{text.cancelButton}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    opacity: 0.65,
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    color: colors.textDark,
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textDark,
    fontSize: 14,
    marginTop: 4,
    opacity: 0.65,
  },
  warningCard: {
    backgroundColor: '#FFF7F5',
    borderColor: '#F2C6C3',
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    marginBottom: 28,
  },
  warningIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FDECEC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  warningTitle: {
    color: '#8F1D16',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  warningText: {
    color: '#5E4543',
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTitle: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  formCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  inputLabel: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 9,
  },
  deleteButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#B42318',
    borderRadius: 16,
    paddingHorizontal: 18,
  },
  deleteButtonPressed: {
    backgroundColor: '#8F1D16',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 9,
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: colors.textDark,
    fontSize: 15,
    fontWeight: '600',
  },
});
