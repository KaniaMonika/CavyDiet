import { router } from 'expo-router';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../constants/styles';
import { useAuthStore } from '../store/authStore';
import AppMenu from './AppMenu';
import { useHerdStore } from '../store/herdStore';
import { Ionicons } from '@expo/vector-icons';
import { useLanguageStore } from '../store/languageStore';
import { translations } from '../constants/translations';

type MenuIconName = keyof typeof Ionicons.glyphMap;

export default function AppNavbar() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const resetHerd = useHerdStore((state) => state.resetHerd);
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const text = translations[language];

  const handleLogout = () => {
    logout();
    resetHerd();
    router.replace('/');
  };

  const menuItems = user
  ? [
      {
        label: text.navHome,
        icon: 'home-outline' as MenuIconName,
        onPress: () => router.push('/home'),
      },
      {
        label: text.navFeeding,
        icon: 'nutrition-outline' as MenuIconName,
        onPress: () => router.push('/feeding'),
      },
      {
        label: text.navHerds,
        icon: 'home-outline' as MenuIconName,
        onPress: () => router.push('/herds'),
      },
      {
        label: text.navPiggies,
        icon: 'paw-outline' as MenuIconName,
        onPress: () => router.push('/piggies'),
      },
      {
        label: text.navStatistics,
        icon: 'stats-chart-outline' as MenuIconName,
        onPress: () => router.push('/statistics'),
      },
      {
        label: text.navAddHerd,
        icon: 'add-circle-outline' as MenuIconName,
        onPress: () => router.push('/herd-setup'),
      },
      {
        label: text.navSettings,
        icon: 'settings-outline' as MenuIconName,
        onPress: () => router.push('/settings'),
      },
      {
        label: text.navLogout,
        icon: 'log-out-outline' as MenuIconName,
        danger: true,
        onPress: handleLogout,
      },
    ]
  : [
      {
        label: text.navAbout,
        icon: 'information-circle-outline' as MenuIconName,
        onPress: () => router.push('/about'),
      },
      {
        label: text.navHelp,
        icon: 'help-circle-outline' as MenuIconName,
        onPress: () => router.push('/info/help'),
      },
    ];

  return (
    <View style={styles.navbar}>
        <View style={styles.leftSide}>
        <AppMenu
          items={menuItems}
          user={user}
          subtitle={text.drawerSubtitle}
        />

        <Pressable
            onPress={() => {
                if (user) {
                router.push('/home');
                } else {
                router.push('/');
                }
            }}
            >
            <Text style={styles.logo}>CavyDiet</Text>
            </Pressable>
        </View>

        <View style={styles.languageSwitcher} accessibilityLabel="Choose language">
          <Pressable
            style={[
              styles.languageButton,
              language === 'en' && styles.languageButtonSelected,
            ]}
            onPress={() => setLanguage('en')}
            accessibilityRole="button"
            accessibilityLabel={text.languageEnglish}
            accessibilityState={{ selected: language === 'en' }}
          >
            <Text style={styles.languageFlag}>🇬🇧</Text>
            <Text
              style={[
                styles.languageCode,
                language === 'en' && styles.languageCodeSelected,
              ]}
            >
              ENG
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.languageButton,
              language === 'pl' && styles.languageButtonSelected,
            ]}
            onPress={() => setLanguage('pl')}
            accessibilityRole="button"
            accessibilityLabel={text.languagePolish}
            accessibilityState={{ selected: language === 'pl' }}
          >
            <Text style={styles.languageFlag}>🇵🇱</Text>
            <Text
              style={[
                styles.languageCode,
                language === 'pl' && styles.languageCodeSelected,
              ]}
            >
              PL
            </Text>
          </Pressable>
        </View>

        <View style={styles.rightSide}>
        {user ? (
            <Text style={styles.username} numberOfLines={1}>
              {text.navGreeting} {user.username}
            </Text>
        ) : (
            <View style={styles.authLinks}>
            <Pressable onPress={() => router.push('/login')}>
                <Text style={styles.authText}>{text.navLogin}</Text>
            </Pressable>

            <Text style={styles.separator}>|</Text>

            <Pressable onPress={() => router.push('/register')}>
                <Text style={styles.authText}>{text.navRegister}</Text>
            </Pressable>
            </View>
        )}
        </View>
    </View>
    );
}

const styles = StyleSheet.create({
    navbar: {
    width: '100%',
    height: 90,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 20,
    },

    leftSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
    },

    languageSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 2,
    backgroundColor: '#DDE4E6',
    },

    languageButton: {
    minWidth: 32,
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 3,
    borderRadius: 12,
    },

    languageButtonSelected: {
    backgroundColor: colors.white,
    },

    languageFlag: {
    fontSize: 12,
    },

    languageCode: {
    color: '#69746C',
    fontSize: 9,
    fontWeight: '700',
    },

    languageCodeSelected: {
    color: colors.orange,
    },

    logo: {
    color: colors.orange,
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: 1,
    },

    rightSide: {
    alignItems: 'flex-end',
    },

    authLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    },

    authText: {
    color: colors.orange,
    fontWeight: 'bold',
    fontSize: 10,
    },

    separator: {
    color: colors.orange,
    fontSize: 13,
    },

    username: {
    color: colors.textDark,
    fontWeight: 'bold',
    fontSize: 13,
    maxWidth: 82,
    },
});
