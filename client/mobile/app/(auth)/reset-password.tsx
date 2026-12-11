import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://10.0.2.2:4000/api/v1'
).replace(/\/+$/, '');

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleReset = async () => {
    setError('');

    if (!token || token.length < 32 || token.length > 200) {
      setError('This password reset link is invalid. Request a new one.');
      return;
    }

    if (password.length < 8) {
      setError('Your password must contain at least 8 characters.');
      return;
    }

    if (password.length > 72) {
      setError('Your password cannot exceed 72 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 429) {
        setError('Too many attempts. Please wait and try again.');
        return;
      }

      if (!response.ok) {
        setError(
          typeof data?.message === 'string'
            ? data.message
            : 'This reset link may have expired or already been used. Request a new one.',
        );
        return;
      }

      setSuccess(true);
      setPassword('');
      setConfirmPassword('');
    } catch {
      setError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>‹ Back</Text>
            </Pressable>

            <View style={styles.brandContainer}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>G</Text>
              </View>
              <Text style={styles.brandName}>GRACE HOTEL</Text>
              <Text style={styles.brandSubtitle}>YOUR COMFORT, OUR PRIORITY</Text>
            </View>

            {success ? (
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Text style={styles.successIconText}>✓</Text>
                </View>

                <Text style={styles.title}>Password updated</Text>
                <Text style={styles.description}>
                  Your password has been changed successfully. You can now sign in using your new
                  password.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace('/login' as never)}
                  style={styles.submitButton}
                >
                  <Text style={styles.submitButtonText}>Go to login</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={styles.headingContainer}>
                  <Text style={styles.title}>Create a new password</Text>
                  <Text style={styles.description}>
                    Choose a strong password that you have not used before.
                  </Text>
                </View>

                {!token ? (
                  <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>
                      No reset token was provided. Open the reset link from your email or request a
                      new password reset.
                    </Text>
                    <Pressable
                      onPress={() => router.replace('/forgot-password' as never)}
                      style={styles.submitButton}
                    >
                      <Text style={styles.submitButtonText}>Request a new link</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.form}>
                    <Text style={styles.label}>New password</Text>
                    <View style={styles.passwordContainer}>
                      <TextInput
                        accessibilityLabel="New password"
                        style={styles.passwordInput}
                        value={password}
                        onChangeText={(value) => {
                          setPassword(value);
                          setError('');
                        }}
                        placeholder="At least 8 characters"
                        placeholderTextColor="#94A3B8"
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="new-password"
                        textContentType="newPassword"
                        editable={!loading}
                      />
                      <Pressable
                        onPress={() => setShowPassword((value) => !value)}
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <Text style={styles.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
                      </Pressable>
                    </View>

                    <Text style={styles.hint}>Use 8–72 characters.</Text>

                    <Text style={styles.label}>Confirm new password</Text>
                    <View style={styles.passwordContainer}>
                      <TextInput
                        accessibilityLabel="Confirm new password"
                        style={styles.passwordInput}
                        value={confirmPassword}
                        onChangeText={(value) => {
                          setConfirmPassword(value);
                          setError('');
                        }}
                        placeholder="Enter your password again"
                        placeholderTextColor="#94A3B8"
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="new-password"
                        textContentType="newPassword"
                        editable={!loading}
                        returnKeyType="done"
                        onSubmitEditing={handleReset}
                      />
                      <Pressable
                        onPress={() => setShowConfirmPassword((value) => !value)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showConfirmPassword ? 'Hide confirmation' : 'Show confirmation'
                        }
                      >
                        <Text style={styles.showText}>{showConfirmPassword ? 'Hide' : 'Show'}</Text>
                      </Pressable>
                    </View>

                    {error ? (
                      <Text accessibilityRole="alert" style={styles.errorText}>
                        {error}
                      </Text>
                    ) : null}

                    <Pressable
                      accessibilityRole="button"
                      disabled={loading}
                      onPress={handleReset}
                      style={({ pressed }) => [
                        styles.submitButton,
                        pressed && !loading && styles.submitButtonPressed,
                        loading && styles.submitButtonDisabled,
                      ]}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.submitButtonText}>Reset password</Text>
                      )}
                    </Pressable>
                  </View>
                )}
              </>
            )}

            <Text style={styles.footer}>
              © {new Date().getFullYear()} Grace Hotel. All rights reserved.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 32,
  },
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 28,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 32,
  },
  backButtonText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 42,
  },
  logo: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#B88A44',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
  },
  brandName: {
    color: '#172554',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 3,
  },
  brandSubtitle: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 6,
  },
  headingContainer: {
    marginBottom: 30,
  },
  title: {
    color: '#0F172A',
    fontSize: 29,
    fontWeight: '800',
    marginBottom: 12,
  },
  description: {
    color: '#64748B',
    fontSize: 15,
    lineHeight: 24,
  },
  form: {
    width: '100%',
  },
  label: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 18,
  },
  passwordContainer: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
  },
  passwordInput: {
    flex: 1,
    height: 52,
    color: '#0F172A',
    fontSize: 15,
  },
  showText: {
    color: '#172554',
    fontSize: 13,
    fontWeight: '700',
    paddingLeft: 10,
    paddingVertical: 10,
  },
  hint: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 8,
  },
  errorContainer: {
    marginTop: 8,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 12,
    lineHeight: 20,
  },
  submitButton: {
    height: 54,
    borderRadius: 12,
    backgroundColor: '#172554',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  submitButtonPressed: {
    opacity: 0.85,
  },
  submitButtonDisabled: {
    opacity: 0.65,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  successContainer: {
    alignItems: 'center',
  },
  successIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successIconText: {
    color: '#15803D',
    fontSize: 34,
    fontWeight: '700',
  },
  footer: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 54,
  },
});
