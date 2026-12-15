import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { commonStyles, colors } from '../constants/styles';
import { useAuthStore } from '../store/authStore';
import { useHerdStore } from '../store/herdStore';
import { useCallback, useState } from 'react';
import { API_URL } from '../constants/api';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import PasswordInput from '../components/PasswordInput';
import {
  localizeApiMessage,
  translations,
} from '../constants/translations';
import { useLanguageStore } from '../store/languageStore';



interface Piggy {
  id: number;
  name: string;
  sex: string;
  weight_g: number;
}

interface Herd {
  id: number;
  user_id: number;
  herd_size: number;
  piggies: Piggy[];
}

export default function Herds() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const language = useLanguageStore((state) => state.language);
  const text = translations[language];
  const setHerd = useHerdStore((state) => state.setHerd);
  const resetHerd = useHerdStore((state) => state.resetHerd);
  const currentHerdId = useHerdStore((state) => state.currentHerdId)
  const [activeHerdIndex, setActiveHerdIndex] = useState(0);
  const [herds, setHerds] = useState<Herd[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [herdToDelete, setHerdToDelete] = useState<Herd | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeletingHerd, setIsDeletingHerd] = useState(false);
  const logout = useAuthStore((state) => state.logout);


  const handleUnauthorized = useCallback(() => {
    logout();
    resetHerd();
    router.replace('/');
  }, [logout, resetHerd]);

 


  useFocusEffect(
    useCallback(() => {
      const fetchHerds = async () => {
        if (!user) {
          return;
        }

        try {
          const response = await fetch(`${API_URL}/herds/my`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          const data = await response.json();

          if (response.status === 401) {
            handleUnauthorized();
            return;
          }

          if (!response.ok) {
            setErrorMessage(
              localizeApiMessage(data.message, language, text.herdFetchFailed)
            );
            setHerds([]);
            return;
          }

          if (!Array.isArray(data)) {
            setErrorMessage(text.invalidHerdsResponse);
            setHerds([]);
            return;
          }

          setHerds(data);

            if (data.length === 0) {
              resetHerd();
              setActiveHerdIndex(0);
              return;
            }

            const activeIndex = data.findIndex(
              (herd) => herd.id === currentHerdId
            );

            if (activeIndex !== -1) {
              setActiveHerdIndex(activeIndex);
              return;
            }

            setActiveHerdIndex(0);

            setHerd(
              data[0].id,
              data[0].herd_size,
              1
            );
        } catch (error) {
          setErrorMessage(text.herdFetchFailed);
        }
      };

      fetchHerds();
    }, [user, token, language, setHerd, resetHerd, currentHerdId, handleUnauthorized])
  );

  const herdPiggiesCount = (count: number) => {
    const key = language === 'pl'
      ? count === 1
        ? 'herdPiggiesCountOne'
        : count % 10 >= 2 &&
            count % 10 <= 4 &&
            (count % 100 < 12 || count % 100 > 14)
          ? 'herdPiggiesCountFew'
          : 'herdPiggiesCountMany'
      : count === 1
        ? 'herdPiggiesCountOne'
        : 'herdPiggiesCountMany';

    return text[key].replace('{count}', String(count));
  };

  if (!user || !token) {
    return (
      <View style={commonStyles.container}>
        <Text>{text.noUserFound}</Text>
      </View>
    );
  }

  if (herds.length === 0) {
  return (
    <View style={commonStyles.container}>
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>{text.noHerdsTitle}</Text>

        <Text style={styles.emptyText}>
          {text.noHerdsMessage}
        </Text>

        <Pressable
          style={styles.emptyButton}
          onPress={() => router.push('/herd-setup')}
        >
          <Text style={styles.emptyButtonText}>{text.createHerdButton}</Text>
        </Pressable>
      </View>
    </View>
  );
}

  if (activeHerdIndex >= herds.length) {
    setActiveHerdIndex(0);
    return null;
  }

  const activeHerd = herds[activeHerdIndex];

  const goPrevious = () => {
    const newIndex = activeHerdIndex === 0
      ? herds.length - 1
      : activeHerdIndex - 1;

    setActiveHerdIndex(newIndex);
    setHerd(
      herds[newIndex].id,
      herds[newIndex].herd_size,
      newIndex + 1
    );
  };

  const goNext = () => {
    const newIndex = activeHerdIndex === herds.length - 1
      ? 0
      : activeHerdIndex + 1;

    setActiveHerdIndex(newIndex);
    setHerd(
      herds[newIndex].id,
      herds[newIndex].herd_size,
      newIndex + 1
    );
  };

  const handleDeleteHerd = (herd: Herd) => {
    setDeletePassword('');
    setHerdToDelete(herd);
  };

  const closeDeleteDialog = () => {
    if (isDeletingHerd) {
      return;
    }

    setHerdToDelete(null);
    setDeletePassword('');
  };

  const deleteHerd = async () => {
    if (!herdToDelete || !token) {
      return;
    }

    if (!deletePassword) {
      Alert.alert(
        text.deletePasswordRequiredTitle,
        text.deletePasswordRequiredMessage
      );
      return;
    }

    try {
      setIsDeletingHerd(true);

      const response = await fetch(`${API_URL}/herds/${herdToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword: deletePassword }),
      });

      const data: { message?: string } = await response
        .json()
        .catch(() => ({}));

      if (
        response.status === 401 &&
        data.message !== 'Current password is incorrect'
      ) {
        setHerdToDelete(null);
        setDeletePassword('');
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        Alert.alert(
          data.message === 'Current password is incorrect'
            ? text.incorrectPasswordTitle
            : text.herdDeleteFailedTitle,
          localizeApiMessage(
            data.message,
            language,
            text.herdDeleteFallback
          )
        );
        return;
      }

      const updatedHerds = herds.filter(
        (herd) => herd.id !== herdToDelete.id
      );

      setHerds(updatedHerds);
      setHerdToDelete(null);
      setDeletePassword('');

      if (updatedHerds.length === 0) {
        resetHerd();
        setActiveHerdIndex(0);
        Alert.alert(text.herdDeletedTitle, text.herdDeletedMessage);
        return;
      }

      const nextActiveIndex =
        activeHerdIndex >= updatedHerds.length
          ? updatedHerds.length - 1
          : activeHerdIndex;

      const nextActiveHerd = updatedHerds[nextActiveIndex];

      setActiveHerdIndex(nextActiveIndex);

      setHerd(
        nextActiveHerd.id,
        nextActiveHerd.herd_size,
        nextActiveIndex + 1
      );

      Alert.alert(text.herdDeletedTitle, text.herdDeletedMessage);
    } catch {
      Alert.alert(text.herdDeleteFailedTitle, text.connectionFailed);
    } finally {
      setIsDeletingHerd(false);
    }
  };

  return (
  <>
  <ScrollView contentContainerStyle={styles.scrollContainer}>
    <View style={styles.switcher}>
      <Pressable style={styles.arrowButton} onPress={goPrevious}>
        <Text style={styles.arrowText}>‹</Text>
      </Pressable>

      <Text style={styles.herdName}>
        {text.herdNameLabel.replace('{number}', String(activeHerdIndex + 1))}
      </Text>

      <Pressable style={styles.arrowButton} onPress={goNext}>
        <Text style={styles.arrowText}>›</Text>
      </Pressable>
    </View>

    <View style={styles.herdCard}>
      <Text style={styles.cardTitle}>{text.herdInfoTitle}</Text>

      <Text style={styles.cardSubtitle}>
        {herdPiggiesCount(activeHerd.piggies.length)}
      </Text>

      <View style={styles.divider} />

      {activeHerd.piggies.map((piggy) => (
        <View key={piggy.id} style={styles.piggyRow}>
          <View style={styles.piggyInfo}>
            <Text style={styles.piggyName} numberOfLines={1}>
              {piggy.name}
            </Text>

            <Text style={styles.piggyDetails}>
              {(piggy.sex === 'boar'
                ? text.sexBoar
                : piggy.sex === 'sow'
                  ? text.sexSow
                  : text.sexUnknown)}{' '}
              • {piggy.weight_g} g
            </Text>
          </View>

          <Ionicons
            name="paw-outline"
            size={22}
            color="#8A948D"
          />
        </View>
      ))}

      <Pressable
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        onPress={() =>
          router.push({
            pathname: '/herd-details/[id]',
            params: {
              id: String(activeHerd.id),
              herdNumber: String(activeHerdIndex + 1),
            },
          })
        }
      >
        <View style={styles.herdButtonContent}>
        <Ionicons
          name="settings-outline"
          size={20}
          color="#FFFFFF"
        />

        <Text style={styles.buttonText}>
          {text.manageHerdButton}
        </Text>
      </View>
    </Pressable>
      <Pressable
        style={({ pressed }) => [
          styles.deleteButton,
          pressed && styles.buttonPressed,
        ]}
        onPress={() => handleDeleteHerd(activeHerd)}
      >
        <View style={styles.herdButtonContent}>
        <Ionicons
          name="trash-outline"
          size={20}
          color="#FFFFFF"
        />

        <Text style={styles.buttonText}>
          {text.deleteHerdButton}
        </Text>
      </View>
    </Pressable>
    </View>
  </ScrollView>

  <Modal
    visible={herdToDelete !== null}
    transparent
    animationType="fade"
    onRequestClose={closeDeleteDialog}
  >
    <KeyboardAvoidingView
      style={styles.modalBackdrop}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.deleteDialog}>
        <View style={styles.deleteDialogIcon}>
          <Ionicons name="warning-outline" size={27} color="#D9534F" />
        </View>

        <Text style={styles.deleteDialogTitle}>
          {text.herdDeleteDialogTitle}
        </Text>
        <Text style={styles.deleteDialogText}>
          {text.herdDeleteDialogMessage}
        </Text>

        <Text style={styles.passwordLabel}>{text.currentPasswordLabel}</Text>
        <PasswordInput
          value={deletePassword}
          onChangeText={setDeletePassword}
          placeholder={text.deleteCurrentPasswordPlaceholder}
          placeholderTextColor="#A4ACA6"
          autoComplete="current-password"
          returnKeyType="done"
          onSubmitEditing={() => void deleteHerd()}
          editable={!isDeletingHerd}
        />

        <View style={styles.dialogButtons}>
          <Pressable
            style={({ pressed }) => [
              styles.cancelDialogButton,
              pressed && styles.dialogButtonPressed,
            ]}
            onPress={closeDeleteDialog}
            disabled={isDeletingHerd}
            accessibilityRole="button"
          >
            <Text style={styles.cancelDialogButtonText}>{text.cancelButton}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.confirmDeleteButton,
              (pressed || isDeletingHerd) && styles.dialogButtonPressed,
              (!deletePassword || isDeletingHerd) && styles.disabledButton,
            ]}
            onPress={() => void deleteHerd()}
            disabled={!deletePassword || isDeletingHerd}
            accessibilityRole="button"
          >
            {isDeletingHerd ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Ionicons name="trash-outline" size={18} color={colors.white} />
                <Text style={styles.confirmDeleteButtonText}>
                  {text.deleteHerdButton}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  </Modal>
  </>
);
}

const styles = StyleSheet.create({
  switcher: {
    width: '85%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  arrowButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },

  arrowText: {
    color: colors.white,
    fontSize: 34,
    lineHeight: 36,
    fontWeight: 'bold',
  },

  herdName: {
    color: colors.textDark,
    fontSize: 20,
    fontWeight: 'bold',
  },

  herdCard: {
    width: '85%',
    backgroundColor: colors.white,
    borderRadius: 25,
    padding: 22,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,

    elevation: 3,
  },

  cardTitle: {
    fontSize: 26,
    color: colors.textDark,
    fontWeight: 'bold',
  },

  cardSubtitle: {
    color: colors.textDark,
    marginTop: 6,
    fontSize: 15,
  },

  divider: {
    height: 1,
    backgroundColor: '#D9D1C7',
    marginVertical: 18,
  },

 piggyRow: {
  backgroundColor: '#F6F8F6',
  borderRadius: 15,
  padding: 14,
  marginBottom: 12,
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',

  borderWidth: 1,
  borderColor: '#E4E9E5',
},

  piggyName: {
    color: colors.textDark,
    fontSize: 17,
    fontWeight: 'bold',
  },

  piggyDetails: {
    color: colors.textDark,
    marginTop: 3,
  },
  piggyInfo: {
    flex: 1,
    marginRight: 12,
  },

  hint: {
    color: colors.textDark,
    textAlign: 'center',
    marginTop: 10,
    fontSize: 13,
  },

  emptyCard: {
    width: '85%',
    backgroundColor: colors.white,
    borderRadius: 25,
    padding: 24,
    alignItems: 'center',

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,

    elevation: 3,
  },

  emptyTitle: {
    color: colors.textDark,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },

  emptyText: {
    color: colors.textDark,
    fontSize: 15,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },

  emptyButton: {
    backgroundColor: colors.orange,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 25,
  },

  emptyButtonText: {
    color: colors.white,
    fontWeight: 'bold',
  },

  manageButton: {
    backgroundColor: colors.orange,
    borderRadius: 25,
    paddingVertical: 12,
    marginTop: 12,
    alignItems: 'center',
  },

  manageButtonText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 15,
  },
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    paddingVertical: 30,
  },

  deleteHerdButton: {
    backgroundColor: '#D9534F',
    borderRadius: 25,
    paddingVertical: 12,
    marginTop: 10,
    alignItems: 'center',
  },

  deleteHerdButtonText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 15,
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

  deleteButton: {
    marginTop: 10,
    minHeight: 56,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    borderRadius: 17,
    backgroundColor: '#D9534F',
    shadowColor: '#D9534F',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },

  herdButtonContent: {
    width: 150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(25, 32, 27, 0.55)',
    padding: 20,
  },

  deleteDialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: '#E4E9E5',
  },

  deleteDialogIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#FCEDEA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  deleteDialogTitle: {
    color: colors.textDark,
    fontSize: 21,
    fontWeight: '800',
  },

  deleteDialogText: {
    color: '#68736B',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 18,
  },

  passwordLabel: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },

  dialogButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },

  cancelDialogButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 15,
    backgroundColor: '#F1F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelDialogButtonText: {
    color: '#455148',
    fontSize: 15,
    fontWeight: '700',
  },

  confirmDeleteButton: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    gap: 7,
    borderRadius: 15,
    backgroundColor: '#D9534F',
    alignItems: 'center',
    justifyContent: 'center',
  },

  confirmDeleteButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },

  dialogButtonPressed: {
    opacity: 0.8,
  },

  disabledButton: {
    opacity: 0.5,
  },
});
