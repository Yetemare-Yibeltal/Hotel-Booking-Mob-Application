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
import { router } from 'expo-router';

const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://10.0.2.2:4000/api/v1'
).replace(/\/+$/, '');

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError('Please enter your email address.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: normalizedEmail }),
      });

      if (response.status === 429) {
        setError('Too many requests. Please wait a moment and try again.');
        return;
      }

      if (!response.ok) {
        setError('We could not process your request right now. Please try again later.');
        return;
      }

      setSuccess(true);
    } catch {
      setError('Unable to connect to the server. Please check your connection and try again.');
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
              <Text style={styles.backButtonText}>‹ Back to login</Text>
            </Pressable>

            <View style={styles.brandContainer}>
              <View style={styles.logo}>
                <Text style={styles.logoText}>G</Text>
              </View>
              <Text style={styles.brandName}>GRACE HOTEL</Text>
              <Text style={styles.brandSubtitle}>YOUR COMFORT, OUR PRIORITY</Text>
            </View>

            {!success ? (
              <>
                <View style={styles.headingContainer}>
                  <Text style={styles.title}>Forgot password?</Text>
                  <Text style={styles.description}>
                    No worries. Enter the email address associated with your account and we will
                    send you instructions to reset your password.
                  </Text>
                </View>

                <View style={styles.form}>
                  <Text style={styles.label}>Email address</Text>

                  <TextInput
                    accessibilityLabel="Email address"
                    style={styles.input}
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value);
                      setError('');
                    }}
                    placeholder="you@example.com"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    editable={!loading}
                    returnKeyType="send"
                    onSubmitEditing={handleSubmit}
                  />

                  {error ? (
                    <Text accessibilityRole="alert" style={styles.errorText}>
                      {error}
                    </Text>
                  ) : null}

                  <Pressable
                    accessibilityRole="button"
                    disabled={loading}
                    onPress={handleSubmit}
                    style={({ pressed }) => [
                      styles.submitButton,
                      pressed && !loading && styles.submitButtonPressed,
                      loading && styles.submitButtonDisabled,
                    ]}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.submitButtonText}>Send reset instructions</Text>
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={styles.successContainer}>
                <View style={styles.successIcon}>
                  <Text style={styles.successIconText}>✓</Text>
                </View>

                <Text style={styles.title}>Check your email</Text>

                <Text style={styles.description}>
                  If an account exists for {email.trim()}, you will receive instructions to reset
                  your password. Please also check your spam folder.
                </Text>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.back()}
                  style={styles.submitButton}
                >
                  <Text style={styles.submitButtonText}>Return to login</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSuccess(false);
                    setError('');
                  }}
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Try another email</Text>
                </Pressable>
              </View>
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
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    color: '#0F172A',
    fontSize: 15,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 10,
    lineHeight: 19,
  },
  submitButton: {
    height: 54,
    borderRadius: 12,
    backgroundColor: '#172554',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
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
  secondaryButton: {
    paddingVertical: 16,
  },
  secondaryButtonText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
  footer: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 54,
  },
});
