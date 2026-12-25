import { useCallback, useState } from 'react';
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
      Alert.alert('Required', 'Please enter your password.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        Alert.alert('Required', 'Please enter your full name.');
        return;
      }

      if (!email.trim() && !phone.trim()) {
        Alert.alert('Required', 'Please provide an email address or phone number.');
        return;
      }
    } else if (!identifier.trim()) {
      Alert.alert('Required', 'Please enter your email address or phone number.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Invalid password', 'Your password must contain at least 8 characters.');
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
          preferredLanguage: 'EN',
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
      Alert.alert('Welcome', 'Your account is ready.');
    } catch (error) {
      Alert.alert(
        'Authentication failed',
        error instanceof Error ? error.message : 'Something went wrong. Please try again.',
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
      Alert.alert('Signed out', 'You have successfully signed out.');
    } catch (error) {
      Alert.alert('Sign out failed', error instanceof Error ? error.message : 'Please try again.');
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
        <Text style={styles.loadingTitle}>Preparing your account</Text>
        <Text style={styles.loadingText}>Please wait a moment...</Text>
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
            <Text style={styles.topBadgeText}>ACCOUNT</Text>
          </View>
        </View>

        <View style={styles.headingArea}>
          <Text style={styles.eyebrow}>{user ? 'WELCOME BACK' : 'YOUR PERSONAL SPACE'}</Text>
          <Text style={styles.heading}>{user ? 'Your Account' : 'Stay connected.'}</Text>
          <Text style={styles.subtitle}>
            {user
              ? 'Manage your profile, saved hotels and reservations.'
              : 'Sign in or create an account to manage your hotel stays.'}
          </Text>
        </View>

        {user ? (
          <View style={styles.profileCard}>
            <View style={styles.profileHero}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{user.fullName.charAt(0).toUpperCase()}</Text>
              </View>

              <View style={styles.profileIdentity}>
                <Text style={styles.profileName}>{user.fullName}</Text>
                <Text style={styles.profileSubtitle}>Hotel Booking Platform customer</Text>
                <View style={styles.memberBadge}>
                  <View style={styles.memberDot} />
                  <Text style={styles.memberBadgeText}>Account active</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Personal information</Text>
              <Text style={styles.sectionCaption}>YOUR PROFILE</Text>
            </View>

            <ProfileRow label="Email address" value={user.email || 'Not provided'} symbol="@" />
            <ProfileRow label="Phone number" value={user.phone || 'Not provided'} symbol="☎" />
            <ProfileRow
              label="Preferred language"
              value={user.preferredLanguage === 'AM' ? 'Amharic' : 'English'}
              symbol="文"
            />

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Verification</Text>
              <Text style={styles.sectionCaption}>ACCOUNT SECURITY</Text>
            </View>

            <VerificationRow label="Email verification" verified={user.emailVerified} />
            <VerificationRow label="Phone verification" verified={user.phoneVerified} />

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Your activity</Text>
              <Text style={styles.sectionCaption}>QUICK ACCESS</Text>
            </View>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/my-bookings')}
            >
              <View style={styles.actionIcon}>
                <Text style={styles.actionIconText}>▤</Text>
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>My bookings</Text>
                <Text style={styles.actionDescription}>
                  View your reservations and stay details.
                </Text>
              </View>
              <Text style={styles.actionArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/favorites')}
            >
              <View style={[styles.actionIcon, styles.favoriteIcon]}>
                <Text style={styles.actionIconText}>♡</Text>
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>Saved hotels</Text>
                <Text style={styles.actionDescription}>Find the hotels you have saved.</Text>
              </View>
              <Text style={styles.actionArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.8}
              onPress={() => router.push('/explore')}
            >
              <View style={[styles.actionIcon, styles.exploreIcon]}>
                <Text style={styles.actionIconText}>⌕</Text>
              </View>
              <View style={styles.actionContent}>
                <Text style={styles.actionTitle}>Discover hotels</Text>
                <Text style={styles.actionDescription}>Explore hotels and available rooms.</Text>
              </View>
              <Text style={styles.actionArrow}>›</Text>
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
                  <Text style={styles.logoutButtonText}>Sign out</Text>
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
                  Sign in
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeButton, mode === 'register' && styles.activeModeButton]}
                onPress={() => switchMode('register')}
                activeOpacity={0.85}
              >
                <Text style={[styles.modeText, mode === 'register' && styles.activeModeText]}>
                  Create account
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formIntro}>
              <Text style={styles.formHeading}>
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </Text>
              <Text style={styles.formSubtitle}>
                {mode === 'login'
                  ? 'Enter your details to access your bookings and saved hotels.'
                  : 'Join us and make your next hotel stay easier to manage.'}
              </Text>
            </View>

            {mode === 'register' && (
              <>
                <FormField
                  label="Full name"
                  placeholder="Enter your full name"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  symbol="●"
                />

                <FormField
                  label="Email address (optional)"
                  placeholder="you@example.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  symbol="@"
                />

                <FormField
                  label="Phone number (optional)"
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
                label="Email or phone number"
                placeholder="Enter your email or phone"
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                symbol="@"
              />
            )}

            <Text style={styles.fieldLabel}>Password</Text>
            <View style={styles.passwordContainer}>
              <View style={styles.inputSymbol}>
                <Text style={styles.inputSymbolText}>◆</Text>
              </View>
              <TextInput
                style={styles.passwordInput}
                placeholder="At least 8 characters"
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
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Text style={styles.passwordToggleText}>{showPassword ? 'HIDE' : 'SHOW'}</Text>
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
                    {mode === 'login' ? 'Sign in to your account' : 'Create account'}
                  </Text>
                  <Text style={styles.primaryButtonArrow}>→</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.formFooter}>
              <Text style={styles.switchText}>
                {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
              </Text>
              <TouchableOpacity onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}>
                <Text style={styles.switchAction}>
                  {mode === 'login' ? 'Create one' : 'Sign in'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.securityNote}>
              <Text style={styles.securityIcon}>✓</Text>
              <Text style={styles.securityText}>Your account information is handled securely.</Text>
            </View>
          </View>
        )}

        <View style={styles.bottomNavigation}>
          <NavItem label="Home" symbol="⌂" onPress={() => router.replace('/')} />
          <NavItem label="Explore" symbol="⌕" onPress={() => router.push('/explore')} />
          <NavItem label="Favorites" symbol="♡" onPress={() => router.push('/favorites')} />
          <NavItem label="Account" symbol="●" active />
        </View>

        <Text style={styles.footerText}>HOTEL BOOKING PLATFORM</Text>
        <Text style={styles.footerSubtext}>Discover your next comfortable stay.</Text>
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

function VerificationRow({ label, verified }: { label: string; verified: boolean }) {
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
          {verified ? '✓ Verified' : 'Not verified'}
        </Text>
      </View>
    </View>
  );
}

function NavItem({
  label,
  symbol,
  active,
  onPress,
}: {
  label: string;
  symbol: string;
  active?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <>
      <Text style={[styles.navSymbol, active && styles.activeNavSymbol]}>{symbol}</Text>
      <Text style={[styles.navText, active && styles.activeNavText]}>{label}</Text>
    </>
  );

  if (active) {
    return <View style={styles.navItem}>{content}</View>;
  }

  return (
    <TouchableOpacity style={styles.navItem} onPress={onPress} activeOpacity={0.7}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'android' ? 38 : 58,
    paddingBottom: 28,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 34,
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
    marginBottom: 25,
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
    fontSize: 32,
    lineHeight: 39,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
    maxWidth: 440,
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileHero: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 23,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 22,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
    borderWidth: 3,
    borderColor: '#E6EFE9',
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
    fontSize: 19,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 13,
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F0',
  },
  profileRowSymbol: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFBFA',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
  },
  actionIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  favoriteIcon: {
    backgroundColor: '#F9EFEF',
  },
  exploreIcon: {
    backgroundColor: '#F6F0E5',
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
    fontSize: 13,
    fontWeight: '900',
  },
  actionDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
  actionArrow: {
    color: COLORS.primary,
    fontSize: 25,
    fontWeight: '500',
    marginLeft: 8,
  },
  logoutButton: {
    minHeight: 52,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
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
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F0F3F0',
    borderRadius: 14,
    padding: 4,
    marginBottom: 24,
  },
  modeButton: {
    flex: 1,
    minHeight: 43,
    borderRadius: 11,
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
    marginBottom: 23,
  },
  formHeading: {
    color: COLORS.primaryDark,
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  formSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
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
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFB',
    borderRadius: 13,
    paddingHorizontal: 12,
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
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFB',
    borderRadius: 13,
    paddingHorizontal: 12,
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
  bottomNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    marginTop: 30,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
    paddingHorizontal: 4,
  },
  navSymbol: {
    color: COLORS.muted,
    fontSize: 21,
    fontWeight: '700',
    marginBottom: 4,
  },
  activeNavSymbol: {
    color: COLORS.primary,
  },
  navText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  activeNavText: {
    color: COLORS.primary,
    fontWeight: '900',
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
