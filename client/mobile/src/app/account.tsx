import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { getCurrentUser, login, logout, register, type AuthProfile } from '../services/auth-api';
import LanguageSwitcher from '../components/forms/LanguageSwitcher';
import { useAppLanguage } from '../hooks/useAppLanguage';

type AuthMode = 'login' | 'register';

const COLORS = {
  primary: '#174B3A',
  primaryDark: '#10382C',
  primaryLight: '#E9F1ED',
  gold: '#C49A45',
  background: '#F5F7F5',
  surface: '#FFFFFF',
  text: '#1D2924',
  muted: '#758078',
  border: '#E5EAE6',
  success: '#24835B',
  successLight: '#E9F5EE',
  danger: '#B54747',
  dangerLight: '#FCEEEE',
  white: '#FFFFFF',
};

export default function AccountScreen() {
  const router = useRouter();

  const { language, setLanguage, t } = useAppLanguage();

  const [mode, setMode] = useState<AuthMode>('login');
  const [user, setUser] = useState<AuthProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      const profile = await getCurrentUser();
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile]),
  );

  const handleAuthentication = async () => {
    if (!password.trim()) {
      Alert.alert(t('common.account.required'), t('common.account.enterPassword'));
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        Alert.alert(t('common.account.required'), t('common.account.enterFullName'));
        return;
      }

      if (!email.trim() && !phone.trim()) {
        Alert.alert(t('common.account.required'), t('common.account.provideContact'));
        return;
      }
    } else if (!identifier.trim()) {
      Alert.alert(t('common.account.required'), t('common.account.enterIdentifier'));
      return;
    }

    if (password.length < 8) {
      Alert.alert(t('common.account.invalidPassword'), t('common.account.passwordLength'));
      return;
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        await register({
          fullName: fullName.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          password,
          preferredLanguage: language === 'am' ? 'AM' : 'EN',
        });
      } else {
        await login({
          identifier: identifier.trim(),
          password,
        });
      }

      const profile = await getCurrentUser();
      setUser(profile);
      setPassword('');
      Alert.alert(t('common.account.welcomeAlert'), t('common.account.accountReady'));
    } catch (error) {
      Alert.alert(
        t('common.account.authenticationFailed'),
        error instanceof Error ? error.message : t('common.account.genericError'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);

    try {
      await logout();
      setUser(null);
      setIdentifier('');
      setPassword('');
      Alert.alert(t('common.account.signedOut'), t('common.account.signedOutMessage'));
    } catch (error) {
      Alert.alert(t('common.account.signOutFailed'), error instanceof Error ? error.message : t('common.account.tryAgain'));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword('');
    setShowPassword(false);
  };

  if (checkingSession) {
    return (
      <View style={styles.centered}>
        <View style={styles.loadingIcon}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
        <Text style={styles.loadingTitle}>{t("common.account.loadingTitle")}</Text>
        <Text style={styles.loadingText}>{t("common.account.loadingMessage")}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>HOTEL BOOKING PLATFORM</Text>
            <View style={styles.brandUnderline} />
          </View>
          <View style={styles.topBadge}>
            <Text style={styles.topBadgeText}>{t('common.account.badge')}</Text>
          </View>
        </View>

        <View style={styles.headingArea}>
          <Text style={styles.eyebrow}>
            {user ? t('common.account.welcomeBack') : t('common.account.personalSpace')}
          </Text>
          <Text style={styles.heading}>
            {user ? t('common.account.title') : t('common.account.stayConnected')}
          </Text>
          <Text style={styles.subtitle}>
            {user ? t('common.account.profileDescription') : t('common.account.guestDescription')}
          </Text>
        </View>

        <View style={styles.languageCard}>
          <Text style={styles.languageTitle}>{t('common.account.appLanguage')}</Text>
          <Text style={styles.languageDescription}>{t('common.account.languageDescription')}</Text>
          <LanguageSwitcher value={language} onChange={setLanguage} />
        </View>

        {user ? (
          <View style={styles.profileCard}>
            <View style={styles.profileHero}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user.fullName.charAt(0).toUpperCase()}</Text>
              </View>

              <View style={styles.profileIdentity}>
                <Text style={styles.profileName}>{user.fullName}</Text>
                <Text style={styles.profileSubtitle}>{t('common.account.customer')}</Text>
                <View style={styles.memberBadge}>
                  <View style={styles.memberDot} />
                  <Text style={styles.memberBadgeText}>{t('common.account.active')}</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>{t('common.account.personalInformation')}</Text>
              <Text style={styles.sectionCaption}>{t('common.account.yourProfile')}</Text>
            </View>
            <TouchableOpacity
              style={styles.editProfileButton}
              activeOpacity={0.8}
              onPress={() => router.push('/profile/edit')}
            >
              <View style={styles.editProfileButtonIcon}>
                <Ionicons name="create-outline" size={19} color={COLORS.primary} />
              </View>
              <Text style={styles.editProfileButtonText}>
                {language === 'am' ? 'መገለጫን አርትዕ' : 'Edit Profile'}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </TouchableOpacity>

            <ProfileRow
              label={t('common.account.email')}
              value={user.email || t('common.account.notProvided')}
              symbol="@"
            />
            <ProfileRow
              label={t('common.account.phone')}
              value={user.phone || t('common.account.notProvided')}
              symbol="☎"
            />
            <ProfileRow
              label={t('common.account.preferredLanguage')}
              value={
                user.preferredLanguage === 'AM'
                  ? t('common.account.amharic')
                  : t('common.account.english')
              }
              symbol="文"
            />

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>{t('common.account.verification')}</Text>
              <Text style={styles.sectionCaption}>{t('common.account.accountSecurity')}</Text>
            </View>

            <VerificationRow
              label={t('common.account.emailVerification')}
              verified={user.emailVerified}
              verifiedLabel={t('common.account.verified')}
              notVerifiedLabel={t('common.account.notVerified')}
            />
            <VerificationRow
              label={t('common.account.phoneVerification')}
              verified={user.phoneVerified}
              verifiedLabel={t('common.account.verified')}
              notVerifiedLabel={t('common.account.notVerified')}
            />

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>{t('common.account.activity')}</Text>
              <Text style={styles.sectionCaption}>{t('common.account.quickAccess')}</Text>
            </View>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/bookings')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="calendar-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{t('common.account.myBookings')}</Text>
                <Text style={styles.actionDescription}>
                  {t('common.account.bookingsDescription')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/reviews')}
            >
              <View style={[styles.actionIcon, styles.exploreIcon]}>
                <Ionicons name="star-outline" size={22} color="#98733A" />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>
                  {language === 'am' ? 'የእኔ ግምገማዎች' : 'My Reviews'}
                </Text>
                <Text style={styles.actionDescription}>
                  {language === 'am'
                    ? 'የሆቴል ቆይታዎን እና የሰጡትን አስተያየት ይመልከቱ'
                    : 'View your hotel feedback and responses'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/favorites')}
            >
              <View style={[styles.actionIcon, styles.favoriteIcon]}>
                <Ionicons name="heart-outline" size={22} color="#B85C69" />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{t('common.account.savedHotels')}</Text>
                <Text style={styles.actionDescription}>
                  {t('common.account.savedHotelsDescription')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/explore')}
            >
              <View style={[styles.actionIcon, styles.exploreIcon]}>
                <Ionicons name="search-outline" size={22} color="#98733A" />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{t('common.account.discoverHotels')}</Text>
                <Text style={styles.actionDescription}>
                  {t('common.account.discoverDescription')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/notifications')}
            >
              <View style={styles.actionIcon}>
                <Ionicons name="notifications-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{t('common.account.notifications')}</Text>
                <Text style={styles.actionDescription}>
                  {t('common.account.notificationsDescription')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/settings/language')}
            >
              <View style={[styles.actionIcon, styles.exploreIcon]}>
                <Ionicons name="language-outline" size={22} color="#98733A" />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{t('common.account.languagePreferences')}</Text>
                <Text style={styles.actionDescription}>
                  {t('common.account.languagePreferencesDescription')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/support')}
            >
              <View style={[styles.actionIcon, styles.supportIcon]}>
                <Ionicons name="help-circle-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>{t('support.title')}</Text>
                <Text style={styles.actionDescription}>{t('support.subtitle')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color={COLORS.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.logoutIcon}>↪</Text>
                  <Text style={styles.logoutButtonText}>{t('common.account.signOut')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formCard}>
            <View style={styles.modeSwitch}>
              <TouchableOpacity
                style={[styles.modeButton, mode === 'login' && styles.activeModeButton]}
                onPress={() => switchMode('login')}
                activeOpacity={0.85}
              >
                <Text style={[styles.modeText, mode === 'login' && styles.activeModeText]}>
                  {t('common.account.signIn')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeButton, mode === 'register' && styles.activeModeButton]}
                onPress={() => switchMode('register')}
                activeOpacity={0.85}
              >
                <Text style={[styles.modeText, mode === 'register' && styles.activeModeText]}>
                  {t('common.account.createAccount')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formIntro}>
              <Text style={styles.formHeading}>
                {mode === 'login'
                  ? t('common.account.welcomeHeading')
                  : t('common.account.createHeading')}
              </Text>
              <Text style={styles.formSubtitle}>
                {mode === 'login'
                  ? t('common.account.loginDescription')
                  : t('common.account.registerDescription')}
              </Text>
            </View>

            {mode === 'register' && (
              <>
                <FormField
                  label={t('common.account.fullName')}
                  placeholder={t('common.account.fullNamePlaceholder')}
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  symbol="●"
                />

                <FormField
                  label={t('common.account.emailOptional')}
                  placeholder="you@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  symbol="@"
                />

                <FormField
                  label={t('common.account.phoneOptional')}
                  placeholder="09XXXXXXXX"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  symbol="☎"
                />
              </>
            )}

            {mode === 'login' && (
              <FormField
                label={t('common.account.emailOrPhone')}
                placeholder={t('common.account.identifierPlaceholder')}
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                symbol="@"
              />
            )}

            <Text style={styles.fieldLabel}>{t('common.account.password')}</Text>
            <View style={styles.passwordContainer}>
              <View style={styles.inputSymbol}>
                <Text style={styles.inputSymbolText}>◆</Text>
              </View>
              <TextInput
                style={styles.passwordInput}
                placeholder={t('common.account.passwordPlaceholder')}
                placeholderTextColor="#9AA39D"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType={mode === 'login' ? 'password' : 'newPassword'}
              />
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword((current) => !current)}
                accessibilityLabel={
                  showPassword ? t('common.account.hidePassword') : t('common.account.showPassword')
                }
              >
                <Text style={styles.passwordToggleText}>
                  {showPassword
                    ? t('common.account.hidePassword')
                    : t('common.account.showPassword')}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.disabledButton]}
              onPress={handleAuthentication}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>
                    {mode === 'login'
                      ? t('common.account.signInButton')
                      : t('common.account.createAccount')}
                  </Text>
                  <Text style={styles.primaryButtonArrow}>→</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.formFooter}>
              <Text style={styles.switchText}>
                {mode === 'login'
                  ? t('common.account.noAccount')
                  : t('common.account.alreadyHaveAccount')}
              </Text>
              <TouchableOpacity onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}>
                <Text style={styles.switchAction}>
                  {mode === 'login' ? t('common.account.createOne') : t('common.account.signIn')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.securityNote}>
              <Text style={styles.securityIcon}>✓</Text>
              <Text style={styles.securityText}>{t('common.account.securityNote')}</Text>
            </View>
          </View>
        )}

        <Text style={styles.footerText}>HOTEL BOOKING PLATFORM</Text>
        <Text style={styles.footerSubtext}>{t('common.account.footer')}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType,
  autoCapitalize,
  symbol,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  symbol: string;
}) {
  return (
    <>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.inputContainer}>
        <View style={styles.inputSymbol}>
          <Text style={styles.inputSymbolText}>{symbol}</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#9AA39D"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize || 'sentences'}
          autoCorrect={false}
        />
      </View>
    </>
  );
}

function ProfileRow({ label, value, symbol }: { label: string; value: string; symbol: string }) {
  return (
    <View style={styles.profileRow}>
      <View style={styles.profileRowSymbol}>
        <Text style={styles.profileRowSymbolText}>{symbol}</Text>
      </View>
      <View style={styles.profileRowContent}>
        <Text style={styles.profileLabel}>{label}</Text>
        <Text style={styles.profileValue}>{value}</Text>
      </View>
    </View>
  );
}

function VerificationRow({ label, verified, verifiedLabel, notVerifiedLabel }: { label: string; verified: boolean; verifiedLabel: string; notVerifiedLabel: string }) {
  return (
    <View style={styles.verificationRow}>
      <Text style={styles.verificationLabel}>{label}</Text>
      <View
        style={[styles.verificationBadge, verified ? styles.verifiedBadge : styles.unverifiedBadge]}
      >
        <Text
          style={[
            styles.verificationBadgeText,
            verified ? styles.verifiedText : styles.unverifiedText,
          ]}
        >
          {verified ? '✓ ' + verifiedLabel : notVerifiedLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 30 : 52,
    paddingBottom: 120,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 24,
  },
  loadingIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  loadingTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 27,
  },
  brand: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  brandUnderline: {
    width: 36,
    height: 3,
    backgroundColor: COLORS.gold,
    borderRadius: 3,
    marginTop: 7,
  },
  topBadge: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  topBadgeText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  headingArea: {
    marginBottom: 27,
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 9,
  },
  heading: {
    color: COLORS.primaryDark,
    fontSize: 34,
    lineHeight: 41,
    fontWeight: "900",
    letterSpacing: -1,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 10,
    maxWidth: 460,
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  editProfileButtonIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
  },
  editProfileButtonText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 3,
  },
  profileHero: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 23,
    padding: 18,
    marginBottom: 27,
  },
  avatar: {
    width: 74,
    height: 74,
    borderRadius: 25,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
    borderWidth: 3,
    borderColor: "#E6EFE9",
  },
  avatarText: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '900',
  },
  profileIdentity: {
    flex: 1,
  },
  profileName: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
  },
  profileSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 9,
  },
  memberDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
    marginRight: 6,
  },
  memberBadgeText: {
    color: COLORS.success,
    fontSize: 10,
    fontWeight: '800',
  },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 17,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },
  sectionCaption: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F0',
  },
  profileRowSymbol: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  profileRowSymbolText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '900',
  },
  profileRowContent: {
    flex: 1,
  },
  profileLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  profileValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  verificationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F0',
  },
  verificationLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  verificationBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  verifiedBadge: {
    backgroundColor: COLORS.successLight,
  },
  unverifiedBadge: {
    backgroundColor: COLORS.dangerLight,
  },
  verificationBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  verifiedText: {
    color: COLORS.success,
  },
  unverifiedText: {
    color: COLORS.danger,
  },
  actionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    padding: 17,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 10,
    elevation: 1,
  },
  actionIcon: {
    width: 49,
    height: 49,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  favoriteIcon: {
    backgroundColor: '#F9EFEF',
  },
  exploreIcon: {
    backgroundColor: '#F6F0E5',
  },
  supportIcon: {
    backgroundColor: '#EAF2ED',
  },
  actionIconText: {
    color: COLORS.primary,
    fontSize: 21,
    fontWeight: '800',
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  actionDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
    lineHeight: 17,
  },
  actionArrow: {
    color: COLORS.primary,
    fontSize: 25,
    fontWeight: '500',
    marginLeft: 8,
  },
  logoutButton: {
    minHeight: 55,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
  },
  logoutIcon: {
    color: COLORS.white,
    fontSize: 20,
    marginRight: 9,
  },
  logoutButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '900',
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 27,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 3,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F0F3F0',
    borderRadius: 15,
    padding: 5,
    marginBottom: 26,
  },
  modeButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  activeModeButton: {
    backgroundColor: COLORS.primary,
  },
  modeText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  activeModeText: {
    color: COLORS.white,
  },
  formIntro: {
    marginBottom: 25,
  },
  formHeading: {
    color: COLORS.primaryDark,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  formSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  fieldLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 8,
    marginTop: 13,
  },
  inputContainer: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFB',
    borderRadius: 15,
    paddingHorizontal: 14,
  },
  inputSymbol: {
    width: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  inputSymbolText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 13,
  },
  passwordContainer: {
    minHeight: 55,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFB',
    borderRadius: 15,
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 13,
    paddingVertical: 13,
  },
  passwordToggle: {
    paddingVertical: 10,
    paddingHorizontal: 5,
  },
  passwordToggleText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  primaryButton: {
    minHeight: 54,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
    paddingHorizontal: 16,
  },
  disabledButton: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  primaryButtonArrow: {
    color: COLORS.white,
    fontSize: 19,
    marginLeft: 12,
    fontWeight: '700',
  },
  formFooter: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },
  switchText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  switchAction: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    marginLeft: 5,
  },
  languageCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  languageTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },
  languageDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 12,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 11,
    padding: 11,
    marginTop: 21,
  },
  securityIcon: {
    color: COLORS.success,
    fontSize: 14,
    fontWeight: '900',
    marginRight: 8,
  },
  securityText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '600',
  },
  footerText: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    textAlign: 'center',
    marginTop: 25,
  },
  footerSubtext: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 5,
  },
});
