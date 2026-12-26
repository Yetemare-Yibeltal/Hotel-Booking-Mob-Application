import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { usePayments } from '../../src/features/payments/payments.hooks';
import type { Payment, PaymentMethod } from '../../src/features/payments/payments.types';
import { getHotelPaymentAccounts } from '../../src/features/payments/payment-accounts.api';
import type { HotelPaymentAccount } from '../../src/features/payments/payment-accounts.api';

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function formatPrice(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'PAID':
      return '#047857';
    case 'FAILED':
      return '#B91C1C';
    case 'CANCELLED':
      return '#64748B';
    default:
      return '#B45309';
  }
}

function getMethodLabel(method: PaymentMethod): string {
  const labels: Record<PaymentMethod, string> = {
    PAY_AT_HOTEL: 'Pay at Hotel',
    BANK_TRANSFER: 'Bank Transfer',
    CBE: 'CBE (Commercial Bank of Ethiopia)',
    TELEBIRR: 'Telebirr',
  };

  return labels[method];
}

export default function PaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const bookingReference = getParam(params.bookingReference);
  const hotelSlug = getParam(params.hotelSlug).trim();

  const {
    payments,
    loading,
    submitting,
    error,
    fetchPayments,
    addPayment,
    refreshPayments,
    clearError,
  } = usePayments(bookingReference);

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('PAY_AT_HOTEL');

  const [activePayment, setActivePayment] = useState<Payment | null>(null);
  const [paymentAccounts, setPaymentAccounts] = useState<HotelPaymentAccount[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsError, setAccountsError] = useState<string | null>(null);

  const loadPayments = useCallback(() => {
    if (bookingReference.trim()) {
      void fetchPayments();
    }
  }, [bookingReference, fetchPayments]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    if (!hotelSlug) {
      setPaymentAccounts([]);
      setAccountsError('Hotel information is missing. Open payment from your booking confirmation.');
      return;
    }

    let cancelled = false;
    setAccountsLoading(true);
    setAccountsError(null);

    getHotelPaymentAccounts(hotelSlug)
      .then((accounts) => {
        if (!cancelled) setPaymentAccounts(accounts.filter((account) => account.isActive));
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setAccountsError(
            requestError instanceof Error ? requestError.message : 'Unable to load hotel payment accounts.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setAccountsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hotelSlug]);

  useEffect(() => {
    if (!activePayment && payments.length > 0) {
      setActivePayment(payments[0]);
    }
  }, [activePayment, payments]);

  const submitPaymentRequest = async (replacingPending: boolean) => {
    clearError();

    try {
      const payment = await addPayment({
        method: selectedMethod,
      });

      setActivePayment(payment);

      Alert.alert(
        replacingPending ? 'Payment method changed' : 'Payment request saved',
        replacingPending
          ? 'Your previous pending request has been cancelled and preserved in payment history. Your new request will remain pending until the hotel verifies and records payment.'
          : 'Your payment request has been recorded. Its status will remain pending until the hotel verifies and records payment.',
      );
    } catch {
      // The hook exposes the actual API error on the screen.
    }
  };

  const handleInitiatePayment = () => {
    const pendingPayment = payments.find(
      (payment) => payment.status === 'PENDING',
    );

    if (pendingPayment && pendingPayment.method !== selectedMethod) {
      Alert.alert(
        'Replace pending payment request?',
        `You already have a pending ${getMethodLabel(pendingPayment.method)} request. Choosing ${getMethodLabel(selectedMethod)} will cancel that pending request and create a new one. Your previous request will remain in payment history.`,
        [
          {
            text: 'Keep current request',
            style: 'cancel',
          },
          {
            text: 'Replace request',
            style: 'destructive',
            onPress: () => {
              void submitPaymentRequest(true);
            },
          },
        ],
      );

      return;
    }

    void submitPaymentRequest(false);
  };

  if (!bookingReference.trim()) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Booking reference missing</Text>
        <Text style={styles.description}>
          We cannot identify the reservation for this payment. Please open your booking details and
          try again.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace('/(tabs)/bookings' as never)}
        >
          <Text style={styles.primaryButtonText}>My bookings</Text>
        </Pressable>
      </View>
    );
  }

  if (loading && payments.length === 0 && !activePayment) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0F766E" />
        <Text style={styles.description}>Loading payment information...</Text>
      </View>
    );
  }

  const displayedPayment = activePayment
    ? payments.find((payment) => payment.id === activePayment.id) ?? activePayment
    : payments[0] ?? null;

  const statusColor = displayedPayment ? getStatusColor(displayedPayment.status) : '#B45309';

  const methodOptions: {
    method: PaymentMethod;
    title: string;
    description: string;
    note: string;
    icon: string;
  }[] = [
    {
      method: 'PAY_AT_HOTEL',
      title: 'Pay at Hotel',
      description: 'Pay directly at the hotel during check-in.',
      note: 'Your payment remains pending until authorized hotel staff verify and record the payment.',
      icon: '🏨',
    },
    {
      method: 'BANK_TRANSFER',
      title: 'Bank Transfer',
      description: 'Choose an available bank account configured by the hotel.',
      note: 'Use one of the active bank account destinations displayed below. Your payment remains pending until hotel staff verify receipt.',
      icon: '🏦',
    },
    {
      method: 'CBE',
      title: 'CBE (Commercial Bank of Ethiopia)',
      description: 'View the hotel’s active Commercial Bank of Ethiopia account details below.',
      note: 'Use the active CBE account details displayed below. Your payment remains pending until hotel staff verify receipt.',
      icon: '🏛️',
    },
    {
      method: 'TELEBIRR',
      title: 'Telebirr',
      description: 'View the hotel’s active Telebirr payment destination below.',
      note: 'Use the active Telebirr details displayed below. Your payment remains pending until hotel staff verify receipt.',
      icon: '📱',
    },
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>SECURE BOOKING PLATFORM</Text>
        <Text style={styles.title}>Payment</Text>
        <Text style={styles.description}>
          Choose how you would like to pay for your reservation. Your payment will be recorded
          securely through the hotel booking system.
        </Text>
      </View>

      <View style={styles.referenceCard}>
        <Text style={styles.label}>BOOKING REFERENCE</Text>
        <Text selectable style={styles.reference}>
          {bookingReference}
        </Text>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Payment information</Text>
          <Text style={styles.errorText}>{error}</Text>

          <Pressable onPress={loadPayments} disabled={loading}>
            <Text style={styles.retryText}>{loading ? 'Loading...' : 'Try again'}</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Choose a payment method</Text>

      {methodOptions.map((option) => {
        const selected = selectedMethod === option.method;

        return (
          <Pressable
            key={option.method}
            style={[styles.methodCard, selected && styles.methodSelected]}
            onPress={() => setSelectedMethod(option.method)}
            disabled={submitting}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled: submitting }}
          >
            <View style={styles.methodHeader}>
              <View style={styles.radioOuter}>
                {selected ? <View style={styles.radioInner} /> : null}
              </View>

              <View style={styles.methodContent}>
                <Text style={styles.methodTitle}>{option.title}</Text>
                <Text style={styles.methodDescription}>{option.description}</Text>
              </View>

              <Text style={styles.methodIcon}>{option.icon}</Text>
            </View>

            <View style={styles.methodDivider} />

            <Text style={styles.methodNote}>{option.note}</Text>
          </Pressable>
        );
      })}

      {selectedMethod !== 'PAY_AT_HOTEL' ? (
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 15, padding: 17, marginBottom: 15, borderWidth: 1, borderColor: '#CBD5E1' }}>
          <Text style={styles.sectionTitle}>
            {selectedMethod === 'TELEBIRR'
              ? 'Hotel Telebirr payment details'
              : selectedMethod === 'CBE'
                ? 'Hotel CBE account details'
                : 'Hotel bank account details'}
          </Text>

          {accountsLoading ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <ActivityIndicator size="small" color="#0F766E" />
              <Text style={{ color: '#64748B', fontSize: 12 }}>Loading active hotel payment destinations...</Text>
            </View>
          ) : accountsError ? (
            <Text style={{ color: '#B91C1C', fontSize: 12, lineHeight: 19 }}>{accountsError}</Text>
          ) : (() => {
            const relevantAccounts = paymentAccounts.filter((account) => {
              if (selectedMethod === 'TELEBIRR') return account.type === 'TELEBIRR';
              if (account.type !== 'BANK_TRANSFER') return false;

              const isCbe = /cbe|commercial bank of ethiopia/i.test(account.providerName);
              return selectedMethod === 'CBE' ? isCbe : !isCbe;
            });

            if (relevantAccounts.length === 0) {
              return (
                <Text style={{ color: '#92400E', fontSize: 12, lineHeight: 19 }}>
                  No active {selectedMethod === 'TELEBIRR' ? 'Telebirr' : selectedMethod === 'CBE' ? 'CBE' : 'bank transfer'} destination is currently configured by this hotel. Contact the hotel directly before sending money.
                </Text>
              );
            }

            return relevantAccounts.map((account) => (
              <View key={account.id} style={{ paddingVertical: 11, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                <Text style={{ color: '#0F172A', fontSize: 14, fontWeight: '900' }}>
                  {account.providerName}
                </Text>
                <Text style={{ color: '#64748B', fontSize: 11, marginTop: 8 }}>ACCOUNT HOLDER</Text>
                <Text selectable style={{ color: '#0F172A', fontSize: 13, fontWeight: '700', marginTop: 3 }}>
                  {account.accountHolderName}
                </Text>
                <Text style={{ color: '#64748B', fontSize: 11, marginTop: 8 }}>
                  {account.type === 'TELEBIRR' ? 'TELEBIRR PHONE NUMBER' : 'ACCOUNT NUMBER'}
                </Text>
                <Text selectable style={{ color: '#0F172A', fontSize: 15, fontWeight: '900', marginTop: 3 }}>
                  {account.type === 'TELEBIRR' ? account.phoneNumber : account.accountNumber}
                </Text>
                {account.instructions ? (
                  <Text style={{ color: '#475569', fontSize: 12, lineHeight: 18, marginTop: 9 }}>
                    {account.instructions}
                  </Text>
                ) : null}
              </View>
            ));
          })()}
          <Text style={{ color: '#92400E', fontSize: 11, lineHeight: 17, marginTop: 10 }}>
            Confirm the destination with the hotel if anything looks incorrect. Your payment remains pending until hotel staff verify it.
          </Text>
        </View>
      ) : null}

      <Pressable
        style={[styles.primaryButton, submitting && styles.buttonDisabled]}
        onPress={handleInitiatePayment}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>
            {displayedPayment ? 'Submit another payment request' : 'Continue with selected method'}
          </Text>
        )}
      </Pressable>

      {displayedPayment ? (
        <View style={styles.paymentCard}>
          <View style={styles.paymentHeader}>
            <Text style={styles.sectionTitle}>Payment information</Text>

            <Pressable
              style={styles.refreshButton}
              onPress={() => void refreshPayments()}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Refresh payment status"
            >
              {loading ? (
                <ActivityIndicator size="small" color="#0F766E" />
              ) : (
                <Text style={styles.refreshButtonText}>Refresh status</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment reference</Text>
            <Text selectable style={styles.detailValue}>
              {displayedPayment.paymentReference}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment method</Text>
            <Text style={styles.detailValue}>{getMethodLabel(displayedPayment.method)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={styles.detailValue}>
              {formatPrice(displayedPayment.amountMinor, displayedPayment.currency)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment status</Text>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {displayedPayment.status.replaceAll('_', ' ')}
            </Text>
          </View>

          {displayedPayment.instructions ? (
            <>
              <View style={styles.methodDivider} />
              <Text style={styles.instructionsTitle}>Payment instructions</Text>
              <Text style={styles.instructionsText}>{displayedPayment.instructions}</Text>
            </>
          ) : null}

          {displayedPayment.status === 'PENDING' ? (
            <View style={styles.pendingNotice}>
              <Text style={styles.pendingTitle}>Awaiting hotel verification</Text>
              <Text style={styles.pendingText}>
                Your payment has not yet been confirmed. Contact the hotel if you need assistance.
              </Text>
            </View>
          ) : null}

          {displayedPayment.status === 'PAID' ? (
            <View style={styles.paidNotice}>
              <Text style={styles.paidTitle}>Payment recorded</Text>
              <Text style={styles.paidText}>The hotel has recorded this payment as paid.</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {payments.length > 0 ? (
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Payment history</Text>
          <Text style={styles.historyDescription}>
            All payment requests for this booking, including previous and cancelled requests.
          </Text>

          {payments.map((payment) => {
            const selected = displayedPayment?.id === payment.id;

            return (
              <Pressable
                key={payment.id}
                style={[styles.historyCard, selected && styles.historyCardSelected]}
                onPress={() => setActivePayment(payment)}
                accessibilityRole="button"
                accessibilityLabel={`View ${getMethodLabel(payment.method)} payment, ${payment.status}`}
              >
                <View style={styles.historyTopRow}>
                  <View style={styles.historyMethodContainer}>
                    <Text style={styles.historyMethod}>
                      {getMethodLabel(payment.method)}
                    </Text>
                    <Text selectable style={styles.historyReference}>
                      {payment.paymentReference}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.historyStatus,
                      { color: getStatusColor(payment.status) },
                    ]}
                  >
                    {payment.status.replaceAll('_', ' ')}
                  </Text>
                </View>

                <View style={styles.historyBottomRow}>
                  <Text style={styles.historyDate}>
                    {Number.isNaN(Date.parse(payment.createdAt))
                      ? 'Date unavailable'
                      : new Date(payment.createdAt).toLocaleString()}
                  </Text>
                  <Text style={styles.historyAmount}>
                    {formatPrice(payment.amountMinor, payment.currency)}
                  </Text>
                </View>

                {selected ? (
                  <Text style={styles.historySelectedLabel}>Currently viewing</Text>
                ) : (
                  <Text style={styles.historyViewLabel}>View payment details</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Pressable
        style={styles.secondaryButton}
        onPress={() => router.replace('/(tabs)/bookings' as never)}
      >
        <Text style={styles.secondaryButtonText}>View my bookings</Text>
      </Pressable>

      <Pressable
        style={styles.backButton}
        onPress={() =>
          router.replace(
            `/booking/confirmation?bookingReference=${encodeURIComponent(
              bookingReference,
            )}` as never,
          )
        }
      >
        <Text style={styles.backButtonText}>Back to booking confirmation</Text>
      </Pressable>

      <Text style={styles.footer}>
        Payment statuses are provided by the booking server. Never transfer money to unverified
        bank accounts.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 48,
  },
  centered: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  header: {
    paddingTop: 12,
    marginBottom: 25,
    backgroundColor: '#F0FDFA',
    borderRadius: 20,
    padding: 19,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  eyebrow: {
    color: '#0F766E',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  title: {
    color: '#0F172A',
    fontSize: 31,
    fontWeight: '900',
    marginTop: 9,
    letterSpacing: -0.7,
  },
  description: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 22,
    marginTop: 11,
    textAlign: 'left',
  },
  referenceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#99F6E4',
    marginBottom: 26,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 11,
    elevation: 2,
  },
  label: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  reference: {
    color: '#0F172A',
    fontSize: 19,
    fontWeight: '900',
    marginTop: 10,
    letterSpacing: 0.5,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 14,
    letterSpacing: -0.2,
  },
  methodCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.045,
    shadowRadius: 9,
    elevation: 2,
  },
  methodSelected: {
    borderColor: '#0F766E',
    backgroundColor: '#F0FDFA',
    borderWidth: 2,
  },
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  radioOuter: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#0F766E',
  },
  methodContent: {
    flex: 1,
  },
  methodTitle: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  methodDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  methodIcon: {
    fontSize: 27,
    marginLeft: 3,
  },
  methodDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 15,
  },
  methodNote: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 20,
  },
  primaryButton: {
    minHeight: 56,
    backgroundColor: '#0F766E',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 12,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 19,
    marginTop: 26,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 11,
    elevation: 2,
  },
  paymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 7,
  },
  refreshButton: {
    minHeight: 39,
    paddingHorizontal: 13,
    borderRadius: 11,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshButtonText: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '900',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 13,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailLabel: {
    color: '#64748B',
    fontSize: 12,
    flex: 1,
    lineHeight: 19,
  },
  detailValue: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '800',
    flex: 1.5,
    textAlign: 'right',
    lineHeight: 19,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '900',
    flex: 1.5,
    textAlign: 'right',
  },
  instructionsTitle: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 9,
  },
  instructionsText: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 22,
  },
  pendingNotice: {
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 15,
    marginTop: 18,
  },
  pendingTitle: {
    color: '#92400E',
    fontSize: 13,
    fontWeight: '900',
  },
  pendingText: {
    color: '#78350F',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  paidNotice: {
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: 15,
    marginTop: 18,
  },
  paidTitle: {
    color: '#047857',
    fontSize: 13,
    fontWeight: '900',
  },
  paidText: {
    color: '#065F46',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 15,
    padding: 17,
    marginBottom: 19,
  },
  errorTitle: {
    color: '#991B1B',
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },
  errorText: {
    color: '#7F1D1D',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
    textAlign: 'center',
  },
  retryText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 12,
  },
  secondaryButton: {
    minHeight: 53,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: '#F0FDFA',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  secondaryButtonText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '900',
  },
  backButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  backButtonText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  historySection: {
    marginTop: 29,
  },
  historyDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 20,
    marginTop: -5,
    marginBottom: 15,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  historyCardSelected: {
    borderColor: '#0F766E',
    backgroundColor: '#F0FDFA',
    borderWidth: 1.5,
  },
  historyTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  historyMethodContainer: {
    flex: 1,
  },
  historyMethod: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '900',
  },
  historyReference: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 6,
  },
  historyStatus: {
    fontSize: 11,
    fontWeight: '900',
  },
  historyBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 15,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  historyDate: {
    color: '#64748B',
    fontSize: 11,
    flex: 1,
    lineHeight: 17,
  },
  historyAmount: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '900',
  },
  historySelectedLabel: {
    color: '#0F766E',
    fontSize: 10,
    fontWeight: '900',
    marginTop: 9,
  },
  historyViewLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 9,
  },
  footer: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 22,
    paddingHorizontal: 10,
  },
});
