import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import type { AuthProfile } from '../../src/services/auth-api';
import { getCurrentUser } from '../../src/services/auth-api';
import { apiRequest } from '../../src/services/apiClient';

export default function EditProfileScreen() {
  const router = useRouter();
  const { language } = useAppLanguage();
  const isAm = language === 'am';

  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'EN' | 'AM'>('EN');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const copy = {
    title: isAm ? 'პროფილის რედაქტირება' : 'Edit profile',
    subtitle: isAm ? 'განაახლეთ თქვენი პირადი ინფორმაცია' : 'Update your personal information',
    personal: isAm ? 'პირადი ინფორმაცია' : 'Personal information',
    fullName: isAm ? 'სრული სახელი' : 'Full name',
    fullNamePlaceholder: isAm ? 'შეიყვანეთ სრული სახელი' : 'Enter your full name',
    email: isAm ? 'ელფოსტა' : 'Email address',
    phone: isAm ? 'ტელეფონის ნომერი' : 'Phone number',
    appLanguage: isAm ? 'სასურველი ენა' : 'Preferred language',
    english: 'English',
    amharic: 'አማርኛ',
    contactNote: isAm
      ? 'ელფოსტისა და ტელეფონის შეცვლა საჭიროებს შესაბამის დადასტურებას.'
      : 'Changing your email or phone requires a separate verification process.',
    save: isAm ? 'ცვლილებების შენახვა' : 'Save changes',
    cancel: isAm ? 'გაუქმება' : 'Cancel',
    loading: isAm ? 'პროფილის ჩატვირთვა...' : 'Loading profile...',
    success: isAm ? 'პროფილი განახლდა' : 'Profile updated',
    successMessage: isAm
      ? 'თქვენი ცვლილებები წარმატებით შეინახა.'
      : 'Your profile changes have been saved successfully.',
    error: isAm ? 'შეცდომა' : 'Error',
    loadError: isAm ? 'პროფილის ჩატვირთვა ვერ მოხერხდა.' : 'Unable to load your profile.',
    nameError: isAm
      ? 'შეიყვანეთ მინიმუმ 2 სიმბოლოსგან შემდგარი სახელი.'
      : 'Please enter a name with at least 2 characters.',
    saveError: isAm
      ? 'პროფილის შენახვა ვერ მოხერხდა. გთხოვთ სცადოთ ხელახლა.'
      : 'Unable to save your profile. Please try again.',
    noEmail: isAm ? 'არ არის მითითებული' : 'Not provided',
  };

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      try {
        const result = await getCurrentUser();

        if (!mounted) return;

        setProfile(result);
        setFullName(result.fullName ?? '');
        setPreferredLanguage(result.preferredLanguage ?? 'EN');
      } catch {
        if (mounted) setError(copy.loadError);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSave() {
    const cleanedName = fullName.trim();

    if (cleanedName.length < 2) {
      Alert.alert(copy.error, copy.nameError);
      return;
    }

    if (
      profile &&
      cleanedName === profile.fullName &&
      preferredLanguage === profile.preferredLanguage
    ) {
      router.back();
      return;
    }

    setSaving(true);
    setError('');

    try {
      const updated = await apiRequest<AuthProfile>(
        '/auth/me',
        {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: cleanedName,
            preferredLanguage,
          }),
        },
        true,
      );

      setProfile(updated);
      setFullName(updated.fullName);
      setPreferredLanguage(updated.preferredLanguage);

      Alert.alert(copy.success, copy.successMessage, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      setError(copy.saveError);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>{copy.loading}</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={42} color="#DC2626" />
        <Text style={styles.errorText}>{error || copy.loadError}</Text>
        <Pressable style={styles.retryButton} onPress={() => router.back()}>
          <Text style={styles.retryText}>{copy.cancel}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel={copy.cancel}
        >
          <Ionicons name="arrow-back" size={23} color="#172033" />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{copy.title}</Text>
          <Text style={styles.headerSubtitle}>{copy.subtitle}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileBanner}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={34} color="#2563EB" />
          </View>
          <View style={styles.bannerText}>
            <Text style={styles.bannerName}>{profile.fullName}</Text>
            <Text style={styles.bannerCaption}>
              {isAm ? 'თქვენი ანგარიში' : 'Your account profile'}
            </Text>
          </View>
          <Ionicons name="shield-checkmark" size={23} color="#16A34A" />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{copy.personal}</Text>

          <Text style={styles.label}>{copy.fullName}</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="person-outline" size={20} color="#64748B" />
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder={copy.fullNamePlaceholder}
              placeholderTextColor="#94A3B8"
              autoCapitalize="words"
              maxLength={100}
              editable={!saving}
              returnKeyType="done"
            />
          </View>

          <Text style={styles.label}>{copy.email}</Text>
          <View style={[styles.inputContainer, styles.readOnlyInput]}>
            <Ionicons name="mail-outline" size={20} color="#64748B" />
            <Text style={styles.readOnlyText}>{profile.email || copy.noEmail}</Text>
            <Ionicons name="lock-closed-outline" size={17} color="#94A3B8" />
          </View>

          <Text style={styles.label}>{copy.phone}</Text>
          <View style={[styles.inputContainer, styles.readOnlyInput]}>
            <Ionicons name="call-outline" size={20} color="#64748B" />
            <Text style={styles.readOnlyText}>{profile.phone || copy.noEmail}</Text>
            <Ionicons name="lock-closed-outline" size={17} color="#94A3B8" />
          </View>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color="#2563EB" />
            <Text style={styles.infoText}>{copy.contactNote}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{copy.appLanguage}</Text>

          <View style={styles.languageOptions}>
            <Pressable
              onPress={() => setPreferredLanguage('EN')}
              disabled={saving}
              style={[styles.languageOption, preferredLanguage === 'EN' && styles.languageSelected]}
            >
              <Text style={styles.languageSymbol}>EN</Text>
              <View style={styles.languageTextContainer}>
                <Text style={styles.languageName}>{copy.english}</Text>
                <Text style={styles.languageDescription}>English language</Text>
              </View>
              <Ionicons
                name={preferredLanguage === 'EN' ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={preferredLanguage === 'EN' ? '#2563EB' : '#94A3B8'}
              />
            </Pressable>

            <Pressable
              onPress={() => setPreferredLanguage('AM')}
              disabled={saving}
              style={[styles.languageOption, preferredLanguage === 'AM' && styles.languageSelected]}
            >
              <Text style={styles.languageSymbol}>አማ</Text>
              <View style={styles.languageTextContainer}>
                <Text style={styles.languageName}>{copy.amharic}</Text>
                <Text style={styles.languageDescription}>የአማርኛ ቋንቋ</Text>
              </View>
              <Ionicons
                name={preferredLanguage === 'AM' ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={preferredLanguage === 'AM' ? '#2563EB' : '#94A3B8'}
              />
            </Pressable>
          </View>
        </View>

        {!!error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={19} color="#DC2626" />
            <Text style={styles.errorBoxText}>{error}</Text>
          </View>
        )}

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [
            styles.saveButton,
            pressed && !saving && styles.buttonPressed,
            saving && styles.buttonDisabled,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="save-outline" size={20} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>{copy.save}</Text>
            </>
          )}
        </Pressable>

        <Pressable onPress={() => router.back()} disabled={saving} style={styles.cancelButton}>
          <Text style={styles.cancelButtonText}>{copy.cancel}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    padding: 28,
  },
  loadingText: {
    marginTop: 14,
    color: '#64748B',
    fontSize: 14,
  },
  errorText: {
    color: '#475569',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 14,
  },
  retryButton: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  retryText: {
    color: '#172033',
    fontWeight: '700',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: '#172033',
    fontSize: 20,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 3,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 45,
  },
  profileBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 17,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    flex: 1,
    marginLeft: 13,
  },
  bannerName: {
    color: '#172033',
    fontSize: 16,
    fontWeight: '800',
  },
  bannerCaption: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 5,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    color: '#172033',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 17,
  },
  label: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 15,
  },
  inputContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  input: {
    flex: 1,
    color: '#172033',
    fontSize: 14,
    paddingVertical: 13,
    paddingHorizontal: 11,
  },
  readOnlyInput: {
    backgroundColor: '#F1F5F9',
  },
  readOnlyText: {
    flex: 1,
    color: '#64748B',
    fontSize: 14,
    marginLeft: 11,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    padding: 13,
    borderRadius: 13,
    marginTop: 15,
    gap: 9,
  },
  infoText: {
    flex: 1,
    color: '#1E40AF',
    fontSize: 12,
    lineHeight: 19,
  },
  languageOptions: {
    gap: 11,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  languageSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  languageSymbol: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#DBEAFE',
    color: '#1D4ED8',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
    fontSize: 14,
    fontWeight: '800',
    paddingTop: 12,
  },
  languageTextContainer: {
    flex: 1,
    marginLeft: 13,
  },
  languageName: {
    color: '#172033',
    fontSize: 14,
    fontWeight: '700',
  },
  languageDescription: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    marginBottom: 15,
    gap: 9,
  },
  errorBoxText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 12,
  },
  saveButton: {
    minHeight: 55,
    borderRadius: 15,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 5,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  cancelButton: {
    alignItems: 'center',
    padding: 16,
    marginTop: 5,
  },
  cancelButtonText: {
    color: '#64748B',
    fontWeight: '700',
    fontSize: 14,
  },
});
