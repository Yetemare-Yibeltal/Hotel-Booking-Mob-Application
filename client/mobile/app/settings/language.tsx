import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import type { AppLanguage } from '../../src/store/languageStore';

const LANGUAGE_OPTIONS: {
  code: AppLanguage;
  name: string;
  nativeName: string;
  description: string;
  flag: string;
}[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    description: 'Use the app in English.',
    flag: 'EN',
  },
  {
    code: 'am',
    name: 'Amharic',
    nativeName: 'አማርኛ',
    description: 'መተግበሪያውን በአማርኛ ይጠቀሙ።',
    flag: 'አማ',
  },
];

export default function LanguageSettingsScreen() {
  const router = useRouter();
  const { language, isLanguageReady, setLanguage } = useAppLanguage();

  const [savingLanguage, setSavingLanguage] = useState<AppLanguage | null>(null);
  const [error, setError] = useState('');

  const handleLanguageChange = async (nextLanguage: AppLanguage) => {
    if (nextLanguage === language || savingLanguage) {
      return;
    }

    setError('');
    setSavingLanguage(nextLanguage);

    try {
      await setLanguage(nextLanguage);
    } catch {
      setError('Unable to save your language preference. Please try again.');
    } finally {
      setSavingLanguage(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={22} color="#172B25" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.headerEyebrow}>PREFERENCES</Text>
            <Text style={styles.headerTitle}>Language</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="language" size={23} color="#176B50" />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Ionicons name="globe-outline" size={34} color="#FFFFFF" />
            </View>

            <Text style={styles.heroTitle}>Your language, your choice.</Text>
            <Text style={styles.heroDescription}>
              Choose the language you prefer for navigating and using the Grace Hotel app.
            </Text>

            <View style={styles.heroFooter}>
              <Ionicons name="checkmark-circle" size={17} color="#D9F4E6" />
              <Text style={styles.heroFooterText}>Your preference is saved on this device.</Text>
            </View>
          </View>

          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>Available languages</Text>
              <Text style={styles.sectionSubtitle}>Select your preferred language</Text>
            </View>

            <View style={styles.countBadge}>
              <Text style={styles.countText}>02</Text>
            </View>
          </View>

          {!isLanguageReady ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="small" color="#176B50" />
              <Text style={styles.loadingText}>Loading your language preference...</Text>
            </View>
          ) : (
            <View style={styles.languageList}>
              {LANGUAGE_OPTIONS.map((option, index) => {
                const selected = language === option.code;
                const saving = savingLanguage === option.code;

                return (
                  <Pressable
                    key={option.code}
                    accessibilityRole="radio"
                    accessibilityState={{
                      checked: selected,
                      disabled: savingLanguage !== null,
                    }}
                    disabled={savingLanguage !== null}
                    onPress={() => handleLanguageChange(option.code)}
                    style={({ pressed }) => [
                      styles.languageCard,
                      selected && styles.selectedLanguageCard,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.languageSymbol,
                        selected && styles.selectedLanguageSymbol,
                        index === 1 && styles.amharicSymbol,
                      ]}
                    >
                      <Text
                        style={[
                          styles.languageSymbolText,
                          selected && styles.selectedLanguageSymbolText,
                        ]}
                      >
                        {option.flag}
                      </Text>
                    </View>

                    <View style={styles.languageDetails}>
                      <View style={styles.languageNameRow}>
                        <Text style={styles.languageName}>{option.name}</Text>

                        {selected && (
                          <View style={styles.activeBadge}>
                            <Text style={styles.activeBadgeText}>ACTIVE</Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.nativeName}>{option.nativeName}</Text>
                      <Text style={styles.languageDescription}>{option.description}</Text>
                    </View>

                    <View style={styles.selectionIndicator}>
                      {saving ? (
                        <ActivityIndicator size="small" color="#176B50" />
                      ) : selected ? (
                        <Ionicons name="checkmark-circle" size={27} color="#176B50" />
                      ) : (
                        <View style={styles.unselectedCircle} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {error ? (
            <View style={styles.errorCard}>
              <Ionicons name="alert-circle-outline" size={19} color="#B42318" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Ionicons name="information-circle-outline" size={23} color="#176B50" />
            </View>

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Language preference</Text>
              <Text style={styles.infoDescription}>
                Changing your language updates the app's translated content wherever translations
                are available. Your bookings and account information remain unchanged.
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Ionicons name="shield-checkmark-outline" size={16} color="#81918A" />
            <Text style={styles.footerText}>
              Your language preference is stored privately on your device.
            </Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F8F6',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EAF0EC',
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#F0F5F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: 13,
  },
  headerEyebrow: {
    color: '#82938A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 3,
  },
  headerTitle: {
    color: '#172B25',
    fontSize: 21,
    fontWeight: '800',
  },
  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: '#EAF5EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 35,
  },
  heroCard: {
    backgroundColor: '#176B50',
    borderRadius: 25,
    padding: 23,
    overflow: 'hidden',
  },
  heroIcon: {
    width: 59,
    height: 59,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 19,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
    marginBottom: 9,
  },
  heroDescription: {
    color: '#E0F0E8',
    fontSize: 14,
    lineHeight: 22,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 19,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.17)',
    gap: 8,
  },
  heroFooterText: {
    color: '#E0F0E8',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 29,
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#172B25',
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#81918A',
    fontSize: 12,
    marginTop: 5,
  },
  countBadge: {
    width: 39,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#E8F2EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: '#176B50',
    fontSize: 12,
    fontWeight: '800',
  },
  languageList: {
    gap: 13,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8EEE9',
    borderRadius: 20,
    padding: 16,
    minHeight: 112,
  },
  selectedLanguageCard: {
    borderColor: '#176B50',
    backgroundColor: '#F3FAF5',
  },
  languageSymbol: {
    width: 53,
    height: 53,
    borderRadius: 17,
    backgroundColor: '#EEF3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedLanguageSymbol: {
    backgroundColor: '#176B50',
  },
  amharicSymbol: {
    backgroundColor: '#F7F0DF',
  },
  languageSymbolText: {
    color: '#176B50',
    fontSize: 12,
    fontWeight: '900',
  },
  selectedLanguageSymbolText: {
    color: '#FFFFFF',
  },
  languageDetails: {
    flex: 1,
    marginLeft: 13,
  },
  languageNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  languageName: {
    color: '#172B25',
    fontSize: 16,
    fontWeight: '800',
  },
  activeBadge: {
    backgroundColor: '#DCEFE2',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  activeBadgeText: {
    color: '#176B50',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  nativeName: {
    color: '#176B50',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  languageDescription: {
    color: '#84928B',
    fontSize: 11,
    marginTop: 5,
    lineHeight: 16,
  },
  selectionIndicator: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 7,
  },
  unselectedCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: '#C9D5CD',
  },
  loadingCard: {
    minHeight: 110,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#81918A',
    fontSize: 12,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3F2',
    borderRadius: 13,
    padding: 13,
    marginTop: 15,
    gap: 9,
  },
  errorText: {
    color: '#B42318',
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#EAF3ED',
    borderRadius: 18,
    padding: 17,
    marginTop: 24,
    gap: 12,
  },
  infoIcon: {
    marginTop: 1,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    color: '#245B43',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 6,
  },
  infoDescription: {
    color: '#587366',
    fontSize: 12,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 22,
    paddingHorizontal: 8,
  },
  footerText: {
    color: '#81918A',
    fontSize: 10,
    lineHeight: 16,
    flex: 1,
  },
  pressed: {
    opacity: 0.75,
  },
});
