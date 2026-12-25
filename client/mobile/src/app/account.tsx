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

export default function AccountScreen() {
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>('login');
  const [user, setUser] = useState<AuthProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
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

  if (checkingSession) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#B68A45" />
        <Text style={styles.loadingText}>Checking your account...</Text>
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
        <View style={styles.header}>
          <Text style={styles.brand}>HOTEL BOOKING PLATFORM</Text>
          <Text style={styles.heading}>Your Account</Text>
          <Text style={styles.subtitle}>Manage your stays and personal information.</Text>
        </View>

        {user ? (
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.fullName.charAt(0).toUpperCase()}</Text>
            </View>

            <Text style={styles.profileName}>{user.fullName}</Text>
            <Text style={styles.profileSubtitle}>Hotel Booking Platform customer</Text>

            <View style={styles.divider} />

            <ProfileRow label="Email" value={user.email || 'Not provided'} />
            <ProfileRow label="Phone" value={user.phone || 'Not provided'} />
            <ProfileRow
              label="Language"
              value={user.preferredLanguage === 'AM' ? 'Amharic' : 'English'}
            />
            <ProfileRow
              label="Email verification"
              value={user.emailVerified ? 'Verified' : 'Not verified'}
            />
            <ProfileRow
              label="Phone verification"
              value={user.phoneVerified ? 'Verified' : 'Not verified'}
            />

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push('/favorites')}
            >
              <Text style={styles.secondaryButtonText}>View saved hotels</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push('/my-bookings')}
            >
              <Text style={styles.secondaryButtonText}>View my bookings</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.logoutButtonText}>Sign Out</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formCard}>
            <View style={styles.modeSwitch}>
              <TouchableOpacity
                style={[styles.modeButton, mode === 'login' && styles.activeModeButton]}
                onPress={() => setMode('login')}
              >
                <Text style={[styles.modeText, mode === 'login' && styles.activeModeText]}>
                  Sign In
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeButton, mode === 'register' && styles.activeModeButton]}
                onPress={() => setMode('register')}
              >
                <Text style={[styles.modeText, mode === 'register' && styles.activeModeText]}>
                  Create Account
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.formHeading}>
              {mode === 'login' ? 'Welcome Back' : 'Join Hotel Booking Platform'}
            </Text>

            <Text style={styles.formSubtitle}>
              {mode === 'login'
                ? 'Sign in to manage your hotel bookings.'
                : 'Create an account to enjoy a better booking experience.'}
            </Text>

            {mode === 'register' && (
              <>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#999999"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                />

                <Text style={styles.label}>Email Address (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="you@example.com"
                  placeholderTextColor="#999999"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />

                <Text style={styles.label}>Phone Number (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="09XXXXXXXX"
                  placeholderTextColor="#999999"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </>
            )}

            {mode === 'login' && (
              <>
                <Text style={styles.label}>Email or Phone Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter email or phone"
                  placeholderTextColor="#999999"
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                />
              </>
            )}

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="At least 8 characters"
              placeholderTextColor="#999999"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleAuthentication}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                </Text>
              )}
            </TouchableOpacity>

            <Text style={styles.switchText}>
              {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            </Text>

            <TouchableOpacity onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
              <Text style={styles.switchAction}>
                {mode === 'login' ? 'Create an account' : 'Sign in instead'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomNavigation}>
          <TouchableOpacity onPress={() => router.replace('/')}>
            <Text style={styles.navText}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/explore')}>
            <Text style={styles.navText}>Explore</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/favorites')}>
            <Text style={styles.navText}>Favorites</Text>
          </TouchableOpacity>

          <Text style={styles.activeNavText}>Account</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.profileRow}>
      <Text style={styles.profileLabel}>{label}</Text>
      <Text style={styles.profileValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8F7F4',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 55,
    paddingBottom: 30,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F7F4',
  },
  loadingText: {
    marginTop: 14,
    color: '#777777',
    fontSize: 14,
  },
  header: {
    marginBottom: 28,
  },
  brand: {
    color: '#B68A45',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 3,
  },
  heading: {
    color: '#25231F',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 12,
  },
  subtitle: {
    color: '#77736B',
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EDEAE4',
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F4F2ED',
    borderRadius: 12,
    padding: 4,
    marginBottom: 25,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 9,
  },
  activeModeButton: {
    backgroundColor: '#FFFFFF',
  },
  modeText: {
    color: '#77736B',
    fontSize: 13,
    fontWeight: '600',
  },
  activeModeText: {
    color: '#9C7135',
  },
  formHeading: {
    color: '#25231F',
    fontSize: 23,
    fontWeight: '800',
  },
  formSubtitle: {
    color: '#77736B',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 22,
  },
  label: {
    color: '#39362F',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 13,
  },
  input: {
    height: 51,
    borderWidth: 1,
    borderColor: '#E6E2DA',
    borderRadius: 11,
    paddingHorizontal: 14,
    color: '#25231F',
    fontSize: 14,
    backgroundColor: '#FFFFFF',
  },
  primaryButton: {
    height: 53,
    backgroundColor: '#A77B3E',
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 25,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  switchText: {
    textAlign: 'center',
    color: '#77736B',
    fontSize: 13,
    marginTop: 22,
  },
  switchAction: {
    textAlign: 'center',
    color: '#A77B3E',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 7,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#EDEAE4',
    alignItems: 'center',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F0E5D3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#A77B3E',
    fontSize: 30,
    fontWeight: '800',
  },
  profileName: {
    color: '#25231F',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 15,
  },
  profileSubtitle: {
    color: '#77736B',
    fontSize: 13,
    marginTop: 5,
  },
  divider: {
    height: 1,
    backgroundColor: '#EDEAE4',
    width: '100%',
    marginVertical: 22,
  },
  profileRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1EFEA',
  },
  profileLabel: {
    color: '#77736B',
    fontSize: 13,
  },
  profileValue: {
    color: '#39362F',
    fontSize: 13,
    fontWeight: '600',
    maxWidth: '58%',
    textAlign: 'right',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#A77B3E',
    borderRadius: 11,
    alignItems: 'center',
    marginTop: 25,
  },
  secondaryButtonText: {
    color: '#A77B3E',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutButton: {
    width: '100%',
    height: 51,
    backgroundColor: '#39362F',
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  bottomNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 35,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E9E5DD',
  },
  navText: {
    color: '#89857D',
    fontSize: 12,
    fontWeight: '600',
  },
  activeNavText: {
    color: '#A77B3E',
    fontSize: 12,
    fontWeight: '800',
  },
});
