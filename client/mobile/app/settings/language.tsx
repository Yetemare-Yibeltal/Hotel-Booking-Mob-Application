import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import type { AppLanguage } from '../../src/store/languageStore';

const languages: {
  code: AppLanguage;
  name: string;
  nativeName: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    description: 'Use English throughout the application.',
    icon: 'language-outline',
  },
  {
    code: 'am',
    name: 'Amharic',
    nativeName: 'አማርኛ',
    description: 'መተግበሪያውን በአማርኛ ይጠቀሙ።',
    icon: 'globe-outline',
  },
];

export default function LanguageSettingsScreen() {
  const router = useRouter();
  const { language, isLanguageReady, setLanguage } = useAppLanguage();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleLanguageChange = async (nextLanguage: AppLanguage) => {
    if (nextLanguage === language || saving) return;

    setSaving(true);
    setError('');

    try {
      await setLanguage(nextLanguage);
    } catch {
      setError(
        nextLanguage === 'am'
          ? 'ቋንቋውን መቀየር አልተቻለም። እንደገና ይሞክሩ።'
          : 'Unable to change the language. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const isAmharic = language === 'am';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={22} color="#17251F" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{isAmharic ? 'የመተግበሪያ ቅንብሮች' : 'APP PREFERENCES'}</Text>
            <Text style={styles.title}>{isAmharic ? 'የቋንቋ ቅንብር' : 'Language'}</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="language" size={23} color="#147D55" />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="globe" size={34} color="#FFFFFF" />
          </View>

          <Text style={styles.heroTitle}>
            {isAmharic ? 'በሚመችዎት ቋንቋ ይጠቀሙ' : 'Your language, your experience'}
          </Text>

          <Text style={styles.heroDescription}>
            {isAmharic
              ? 'በመተግበሪያው ውስጥ ለመጠቀም የሚፈልጉትን ቋንቋ ይምረጡ።'
              : 'Choose the language you prefer to use throughout the app. You can change it whenever you want.'}
          </Text>

          <View style={styles.currentLanguage}>
            <View style={styles.currentDot} />
            <Text style={styles.currentLanguageText}>
              {isAmharic ? 'አሁን የተመረጠው፦ አማርኛ' : 'CURRENT LANGUAGE: ENGLISH'}
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>
              {isAmharic ? 'ቋንቋ ይምረጡ' : 'Choose your language'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {isAmharic ? 'ከሚከተሉት አማራጮች አንዱን ይምረጡ።' : 'Select one of the available options.'}
            </Text>
          </View>
          <Ionicons name="options-outline" size={21} color="#8B9891" />
        </View>

        {!isLanguageReady ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="small" color="#147D55" />
            <Text style={styles.loadingText}>{isAmharic ? 'የቋንቋ ምርጫ በመጫን ላይ...' : 'Loading language preference...'}</Text>
          </View>
        ) : (
          <View style={styles.languageList}>
            {languages.map((item) => {
              const selected = language === item.code;

              return (
                <Pressable
                  key={item.code}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: saving }}
                  disabled={saving}
                  onPress={() => handleLanguageChange(item.code)}
                  style={({ pressed }) => [
                    styles.languageCard,
                    selected && styles.selectedCard,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={[styles.languageIcon, selected && styles.selectedLanguageIcon]}>
                    <Ionicons name={item.icon} size={25} color={selected ? '#147D55' : '#66746C'} />
                  </View>

                  <View style={styles.languageInfo}>
                    <Text style={styles.languageName}>{item.name}</Text>
                    <Text style={styles.nativeName}>{item.nativeName}</Text>
                    <Text style={styles.languageDescription}>{item.description}</Text>
                  </View>

                  <View style={[styles.radioOuter, selected && styles.radioSelected]}>
                    {selected && <View style={styles.radioInner} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {saving && (
          <View style={styles.savingRow}>
            <ActivityIndicator size="small" color="#147D55" />
            <Text style={styles.savingText}>
              {isAmharic ? 'ቋንቋው በመቀየር ላይ ነው...' : 'Saving your preference...'}
            </Text>
          </View>
        )}

        {!!error && (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={20} color="#B42318" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Ionicons name="information-circle-outline" size={23} color="#147D55" />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              {isAmharic ? 'ስለ ቋንቋ ምርጫዎ' : 'About your preference'}
            </Text>
            <Text style={styles.infoDescription}>
              {isAmharic
                ? 'የቋንቋ ምርጫዎ በመሣሪያዎ ላይ ይቀመጣል። በማንኛውም ጊዜ መቀየር ይችላሉ።'
                : 'Your language preference is saved on this device and will be restored when you open the app again.'}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Ionicons name="shield-checkmark-outline" size={16} color="#87948C" />
          <Text style={styles.footerText}>
            {isAmharic ? 'የቋንቋ ምርጫዎ በመሣሪያዎ ላይ ይቀመጣል' : 'Your language preference is saved on your device'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F6F8F6',
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 44,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 13,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8EDE9',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#147D55',
    marginBottom: 4,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: '#17251F',
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#E7F3EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: '#126B4B',
    borderRadius: 25,
    padding: 24,
    marginBottom: 30,
    overflow: 'hidden',
    shadowColor: '#126B4B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.17,
    shadowRadius: 14,
    elevation: 5,
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
    marginBottom: 9,
  },
  heroDescription: {
    color: '#E2F1E9',
    fontSize: 14,
    lineHeight: 22,
  },
  currentLanguage: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.13)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 30,
    marginTop: 19,
    gap: 8,
  },
  currentDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F2C66D',
  },
  currentLanguageText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#17251F',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#7B8981',
    marginTop: 5,
  },
  languageList: {
    gap: 13,
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E8EDE9',
    padding: 17,
    gap: 14,
    shadowColor: '#17251F',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 9,
    elevation: 2,
  },
  selectedCard: {
    borderColor: '#16815A',
    backgroundColor: '#F2F9F4',
    shadowColor: '#16815A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 3,
  },
  languageIcon: {
    width: 51,
    height: 51,
    borderRadius: 17,
    backgroundColor: '#F0F3F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedLanguageIcon: {
    backgroundColor: '#E0F0E6',
  },
  languageInfo: {
    flex: 1,
  },
  languageName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#17251F',
  },
  nativeName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#147D55',
    marginTop: 3,
  },
  languageDescription: {
    color: '#7B8981',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  radioOuter: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#C8D2CB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: '#147D55',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#147D55',
  },
  loadingCard: {
    minHeight: 110,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E8EDE9',
  },
  loadingText: {
    color: '#7B8981',
    fontSize: 12,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 16,
  },
  savingText: {
    color: '#65756B',
    fontSize: 12,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FEF3F2',
    borderRadius: 13,
    padding: 13,
    marginTop: 15,
  },
  errorText: {
    flex: 1,
    color: '#B42318',
    fontSize: 12,
    lineHeight: 18,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#EAF3ED',
    borderRadius: 20,
    padding: 18,
    marginTop: 25,
    gap: 12,
    borderWidth: 1,
    borderColor: '#DCEAE0',
  },
  infoIcon: {
    paddingTop: 1,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#205A40',
    marginBottom: 5,
  },
  infoDescription: {
    color: '#587565',
    fontSize: 12,
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 23,
  },
  footerText: {
    color: '#87948C',
    fontSize: 10,
  },
  pressed: {
    opacity: 0.78,
  },
});
