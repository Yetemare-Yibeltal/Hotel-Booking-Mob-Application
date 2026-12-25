import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import {
  getBookingPayments,
  initiatePayment,
  Payment,
  PaymentMethod,
} from '../../services/payment-api';
import BottomTabBar from '../../components/navigation/BottomTabBar';

const COLORS = {
  background: '#F5F7F5',
  white: '#FFFFFF',
  primary: '#174B3A',
  primaryDark: '#10382C',
  light: '#E8F2ED',
  gold: '#D6AC62',
  goldLight: '#FBF4E8',
  text: '#17211D',
  muted: '#84918A',
  border: '#E6EBE7',
  error: '#B42318',
  success: '#16834A',
  warning: '#B7791F',
};

function formatMoney(amountMinor: number, currency: string) {
  return `${currency} ${(amountMinor / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMethod(method: PaymentMethod) {
  switch (method) {
    case 'PAY_AT_HOTEL':
      return 'Pay at Hotel';
    case 'BANK_TRANSFER':
      return 'Bank Transfer';
    case 'CBE':
      return 'Commercial Bank of Ethiopia';
    case 'TELEBIRR':
      return 'Telebirr';
    default:
      return method;
  }
}

function methodDescription(method: PaymentMethod) {
  switch (method) {
    case 'PAY_AT_HOTEL':
      return 'Pay directly at the hotel. Staff will verify and record your payment.';
    case 'BANK_TRANSFER':
      return 'Use the hotel’s verified bank account details and keep your transfer receipt.';
    case 'CBE':
      return 'Use the hotel’s verified CBE payment destination and retain your transaction reference.';
    case 'TELEBIRR':
      return 'Use the hotel’s verified Telebirr destination and retain your transaction reference.';
    default:
      return 'Follow the hotel payment instructions.';
  }
}

function methodIcon(method: PaymentMethod) {
  switch (method) {
    case 'PAY_AT_HOTEL':
      return '⌂';
    case 'BANK_TRANSFER':
      return '▤';
    case 'CBE':
      return '▥';
    case 'TELEBIRR':
      return '◉';
    default:
      return '◇';
  }
}

function statusColor(status: Payment['status']) {
  switch (status) {
    case 'PAID':
      return COLORS.success;
    case 'FAILED':
    case 'CANCELLED':
      return COLORS.error;
    default:
      return COLORS.warning;
  }
}

function statusBackground(status: Payment['status']) {
  switch (status) {
    case 'PAID':
      return '#E8F5EC';
    case 'FAILED':
    case 'CANCELLED':
      return '#FDECEC';
    default:
      return '#FBF4E8';
  }
}

export default function PaymentScreen() {
  const params = useLocalSearchParams<{ reference: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;

  const reference = Array.isArray(params.reference) ? params.reference[0] : params.reference;

  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('PAY_AT_HOTEL');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const paymentMethods: PaymentMethod[] = ['PAY_AT_HOTEL', 'BANK_TRANSFER', 'CBE', 'TELEBIRR'];

  const loadPayments = useCallback(async () => {
    if (!reference) {
      setError('Booking reference is missing.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      setError('');
      setPayments(await getBookingPayments(reference));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load payment information.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [reference]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleInitiatePayment = async () => {
    if (!reference || submitting) return;

    try {
      setSubmitting(true);
      setError('');

      const payment = await initiatePayment(reference, selectedMethod);

      setPayments((current) => [payment, ...current.filter((item) => item.id !== payment.id)]);

      Alert.alert(
        'Payment request created',
        'Your payment request has been recorded. It remains pending until the hotel verifies your payment.',
      );
    } catch (err) {
      Alert.alert(
        'Payment request failed',
        err instanceof Error ? err.message : 'Unable to initiate payment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    void loadPayments();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, isWide && styles.pageWide]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.backText}>Back</Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={styles.eyebrow}>SECURE CHECKOUT</Text>
            <Text style={styles.title}>Payment</Text>
            <Text style={styles.subtitle}>
              Choose your preferred payment method and manage your reservation payment in one place.
            </Text>
          </View>

          <View style={styles.referenceCard}>
            <View style={styles.referenceIcon}>
              <Text style={styles.referenceIconText}>✓</Text>
            </View>
            <View style={styles.referenceContent}>
              <Text style={styles.mutedLabel}>BOOKING REFERENCE</Text>
              <Text selectable style={styles.reference}>
                {reference || 'Unavailable'}
              </Text>
            </View>
            <View style={styles.referenceBadge}>
              <Text style={styles.referenceBadgeText}>BOOKING</Text>
            </View>
          </View>

          <View style={[styles.columns, isWide && styles.columnsWide] }>
            <View style={[styles.mainColumn, isWide && styles.mainColumnWide]}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionEyebrow}>PAYMENT OPTIONS</Text>
                  <Text style={styles.sectionTitle}>How would you like to pay?</Text>
                </View>
                <Text style={styles.optionCount}>04 METHODS</Text>
              </View>

              {paymentMethods.map((method) => {
                const selected = selectedMethod === method;

                return (
                  <Pressable
                    key={method}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={[styles.methodCard, selected && styles.selectedCard]}
                    onPress={() => setSelectedMethod(method)}
                  >
                    <View style={styles.methodIcon}>
                      <Text style={styles.methodIconText}>{methodIcon(method)}</Text>
                    </View>

                    <View style={styles.methodContent}>
                      <Text style={styles.methodTitle}>{formatMethod(method)}</Text>
                      <Text style={styles.methodDescription}>{methodDescription(method)}</Text>
                    </View>

                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected ? <View style={styles.radioInner} /> : null}
                    </View>
                  </Pressable>
                );
              })}

              <View style={styles.verificationNotice}>
                <Text style={styles.noticeIcon}>i</Text>
                <View style={styles.noticeContent}>
                  <Text style={styles.noticeTitle}>Payment verification</Text>
                  <Text style={styles.noticeText}>
                    Payment requests remain pending until authorized hotel staff verify the payment.
                    Always use the hotel’s verified payment details.
                  </Text>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                  submitting && styles.disabledButton,
                ]}
                disabled={submitting || !reference}
                onPress={handleInitiatePayment}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>Create payment request</Text>
                    <Text style={styles.buttonArrow}>→</Text>
                  </>
                )}
              </Pressable>

              <Text style={styles.footerNote}>
                Creating a payment request does not confirm that money has been received.
              </Text>
            </View>

            <View style={[styles.historyColumn, isWide && styles.historyColumnWide]}>
              <View style={styles.historyHeader}>
                <View>
                  <Text style={styles.sectionEyebrow}>YOUR TRANSACTIONS</Text>
                  <Text style={styles.sectionTitle}>Payment history</Text>
                </View>

                <Pressable
                  onPress={() => void loadPayments()}
                  style={styles.refreshButton}
                  disabled={loading}
                >
                  <Text style={styles.refreshText}>Refresh ↻</Text>
                </Pressable>
              </View>

              {error ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorIcon}>!</Text>
                  <Text style={styles.errorText}>{error}</Text>
                  <Pressable onPress={() => void loadPayments()}>
                    <Text style={styles.retryText}>Try again</Text>
                  </Pressable>
                </View>
              ) : null}

              {loading ? (
                <View style={styles.loadingCard}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                  <Text style={styles.loadingText}>Loading payment records...</Text>
                </View>
              ) : payments.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIcon}>
                    <Text style={styles.emptyIconText}>▤</Text>
                  </View>
                  <Text style={styles.emptyTitle}>No payment requests yet</Text>
                  <Text style={styles.emptyDescription}>
                    Your payment records will appear here after you create your first payment
                    request.
                  </Text>
                </View>
              ) : (
                payments.map((payment) => (
                  <View key={payment.id} style={styles.paymentCard}>
                    <View style={styles.paymentTop}>
                      <View style={styles.paymentIcon}>
                        <Text style={styles.paymentIconText}>{methodIcon(payment.method)}</Text>
                      </View>

                      <View style={styles.paymentHeading}>
                        <Text style={styles.paymentMethod}>{formatMethod(payment.method)}</Text>
                        <Text style={styles.createdAt}>
                          {new Date(payment.createdAt).toLocaleString()}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: statusBackground(payment.status) },
                        ]}
                      >
                        <Text style={[styles.status, { color: statusColor(payment.status) }]}>
                          {payment.status}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.amount}>
                      {formatMoney(payment.amountMinor, payment.currency)}
                    </Text>

                    <Text style={styles.paymentReference}>
                      Payment reference: {payment.paymentReference}
                    </Text>

                    {payment.instructions ? (
                      <View style={styles.instructions}>
                        <Text style={styles.instructionsTitle}>Hotel instructions</Text>
                        <Text style={styles.instructionsText}>{payment.instructions}</Text>
                      </View>
                    ) : null}

                    {payment.status === 'PENDING' ? (
                      <View style={styles.pendingNotice}>
                        <Text style={styles.pendingNoticeText}>Awaiting hotel verification</Text>
                      </View>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          </View>

          <Text style={styles.footerBrand}>HOTEL BOOKING PLATFORM</Text>
        </View>
      </ScrollView>
      <BottomTabBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 110,
  },
  page: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 19,
    paddingTop: 8,
  },
  pageWide: {
    maxWidth: 1120,
    paddingHorizontal: 32,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 12,
    marginBottom: 12,
  },
  backArrow: {
    color: COLORS.primary,
    fontSize: 27,
    lineHeight: 28,
    marginRight: 8,
  },
  backText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  header: {
    marginBottom: 23,
  },
  eyebrow: {
    color: '#A38A5D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 9,
  },
  title: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
    maxWidth: 580,
  },
  referenceCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 17,
    padding: 17,
    marginBottom: 25,
    flexDirection: 'row',
    alignItems: 'center',
  },
  referenceIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  referenceIconText: {
    color: COLORS.white,
    fontSize: 21,
    fontWeight: '900',
  },
  referenceContent: {
    flex: 1,
  },
  mutedLabel: {
    color: '#C6D9CE',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  reference: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 6,
  },
  referenceBadge: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  referenceBadgeText: {
    color: COLORS.white,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  columns: {
    flexDirection: 'column',
    gap: 25,
  },
  columnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  mainColumnWide: {
    flex: 1.1,
  },
  historyColumn: {
    width: '100%',
    minWidth: 0,
  },
  historyColumnWide: {
    flex: 0.9,
    width: undefined,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionEyebrow: {
    color: '#A38A5D',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },
  optionCount: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  methodCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 15,
    marginBottom: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectedCard: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: '#F9FCFA',
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodIconText: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '900',
  },
  methodContent: {
    flex: 1,
  },
  methodTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  methodDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.7,
    borderColor: '#B6C1BA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  verificationNotice: {
    backgroundColor: COLORS.goldLight,
    borderRadius: 13,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 5,
    marginBottom: 12,
  },
  noticeIcon: {
    color: '#92713D',
    fontSize: 15,
    fontWeight: '900',
    marginRight: 10,
  },
  noticeContent: {
    flex: 1,
  },
  noticeTitle: {
    color: '#806B48',
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 5,
  },
  noticeText: {
    color: '#806B48',
    fontSize: 10,
    lineHeight: 17,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    minHeight: 54,
    paddingHorizontal: 17,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  buttonArrow: {
    color: COLORS.gold,
    fontSize: 18,
    fontWeight: '900',
    marginLeft: 12,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  disabledButton: {
    opacity: 0.55,
  },
  footerNote: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 11,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  refreshButton: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: COLORS.light,
    borderRadius: 8,
  },
  refreshText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  loadingCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 12,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 23,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    width: 53,
    height: 53,
    borderRadius: 17,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  emptyIconText: {
    color: COLORS.primary,
    fontSize: 25,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7,
    maxWidth: 290,
  },
  paymentCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  paymentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paymentIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentIconText: {
    color: COLORS.primary,
    fontSize: 19,
    fontWeight: '900',
  },
  paymentHeading: {
    flex: 1,
    minWidth: 0,
  },
  paymentMethod: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },
  createdAt: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  status: {
    fontSize: 8,
    fontWeight: '900',
  },
  amount: {
    color: COLORS.primary,
    fontSize: 23,
    fontWeight: '900',
    marginTop: 15,
  },
  paymentReference: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 7,
  },
  instructions: {
    backgroundColor: '#F2F6F4',
    borderRadius: 10,
    padding: 13,
    marginTop: 13,
  },
  instructionsTitle: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 6,
  },
  instructionsText: {
    color: '#52635B',
    fontSize: 11,
    lineHeight: 18,
  },
  pendingNotice: {
    backgroundColor: COLORS.goldLight,
    borderRadius: 8,
    padding: 9,
    marginTop: 12,
  },
  pendingNoticeText: {
    color: '#806B48',
    fontSize: 10,
    fontWeight: '800',
  },
  errorCard: {
    backgroundColor: '#FDECEC',
    borderRadius: 12,
    padding: 15,
    marginBottom: 13,
  },
  errorIcon: {
    color: COLORS.error,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 5,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 11,
    lineHeight: 17,
  },
  retryText: {
    color: COLORS.error,
    fontWeight: '900',
    fontSize: 11,
    marginTop: 10,
  },
  footerBrand: {
    color: '#A0AAA3',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 32,
  },
});
