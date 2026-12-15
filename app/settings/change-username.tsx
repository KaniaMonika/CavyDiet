import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { API_URL } from '../../constants/api';
import { colors } from '../../constants/styles';
import { useAuthStore } from '../../store/authStore';
import {
  localizeAuthMessage,
  translations,
} from '../../constants/translations';
import { useLanguageStore } from '../../store/languageStore';

export default function ChangeUsernameScreen() {
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const updateUsername = useAuthStore(
    (state) => state.updateUsername
  );

  const [newUsername, setNewUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChangeUsername = async () => {
    const trimmedUsername = newUsername.trim();

    if (!trimmedUsername) {
      Alert.alert(
        text.missingInformation,
        text.usernameEnterNewMessage
      );
      return;
    }

    if (trimmedUsername.length < 3) {
      Alert.alert(
        text.usernameTooShortTitle,
        text.usernameTooShort
      );
      return;
    }

    if (trimmedUsername.length > 50) {
      Alert.alert(
        text.usernameTooLongTitle,
        text.usernameTooLongMessage
      );
      return;
    }

    if (
      trimmedUsername.toLowerCase() ===
      user?.username.trim().toLowerCase()
    ) {
      Alert.alert(
        text.usernameUnchangedTitle,
        text.usernameDifferentMessage
      );
      return;
    }

    if (!token) {
      Alert.alert(
        text.sessionExpiredTitle,
        text.loginAgainMessage
      );
      return;
    }

    try {
      setIsLoading(true);

      const response = await fetch(
        `${API_URL}/auth/change-username`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            username: trimmedUsername,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || text.usernameUpdateFallback
        );
      }

      updateUsername(data.username);

      Alert.alert(
        text.usernameUpdatedTitle,
        text.usernameUpdatedMessage,
        [
          {
            text: text.doneButton,
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : text.genericError;

      Alert.alert(
        text.usernameUnableTitle,
        localizeAuthMessage(
          message,
          language,
          text.usernameUpdateFallback
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scrollView}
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
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color="#29352D"
            />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>
              {text.usernameScreenTitle}
            </Text>

            <Text style={styles.subtitle}>
              {text.usernameScreenSubtitle}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          {text.usernameSectionTitle}
        </Text>

        <View style={styles.formCard}>
          <View style={styles.inputGroupLast}>
            <Text style={styles.inputLabel}>
              {text.usernameNewLabel}
            </Text>

            <View style={styles.inputContainer}>
              <Ionicons
                name="person-outline"
                size={20}
                color="#8A948D"
              />

              <TextInput
                style={styles.input}
                value={newUsername}
                onChangeText={setNewUsername}
                placeholder={
                  user?.username
                    ? text.usernameCurrentPlaceholder.replace(
                        '{username}',
                        user.username
                      )
                    : text.usernameNewPlaceholder
                }
                placeholderTextColor="#A4ACA6"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={50}
                returnKeyType="done"
                onSubmitEditing={handleChangeUsername}
                editable={!isLoading}
              />
            </View>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
            isLoading && styles.buttonDisabled,
          ]}
          onPress={handleChangeUsername}
          disabled={isLoading}
        >
          <Ionicons
            name="person-circle-outline"
            size={21}
            color="#FFFFFF"
          />

          <Text style={styles.buttonText}>
            {isLoading
              ? text.usernameUpdating
              : text.usernameUpdateButton}
          </Text>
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

  scrollView: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 60,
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
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  backButtonPressed: {
    opacity: 0.7,
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#29352D',
  },

  subtitle: {
    marginTop: 3,
    fontSize: 14,
    color: '#7A857D',
  },

  sectionTitle: {
    marginLeft: 4,
    marginBottom: 10,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#89928B',
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },

  inputGroupLast: {
    marginBottom: 0,
  },

  inputLabel: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    color: '#4E5B53',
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

  button: {
    marginTop: 25,
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    borderRadius: 17,
    backgroundColor: colors.orange,
    shadowColor: colors.orange,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },

  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
