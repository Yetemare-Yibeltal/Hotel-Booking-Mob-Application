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
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import {
  getBookingPayments,
  initiatePayment,
  Payment,
  PaymentMethod,
} from '../../services/payment-api';

function formatMoney(amountMinor: number, currency: string) {
  return `${currency} ${(amountMinor / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMethod(method: PaymentMethod) {
  return method === 'PAY_AT_HOTEL' ? 'Pay at Hotel' : 'Bank Transfer';
}

function statusColor(status: Payment['status']) {
  switch (status) {
    case 'PAID':
      return '#16834A';
    case 'FAILED':
    case 'CANCELLED':
      return '#D04444';
    default:
      return '#B7791F';
  }
}

export default function PaymentScreen() {
  const params = useLocalSearchParams<{ reference: string }>();
  const router = useRouter();
  const reference = Array.isArray(params.reference)
    ? params.reference[0]
    : params.reference;

  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethod>('PAY_AT_HOTEL');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadPayments = useCallback(async () => {
    if (!reference) {
      setError('Booking reference is missing.');
      setLoading(false);
      return;
    }

    try {
      setError('');
      setPayments(await getBookingPayments(reference));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load payment information.',
      );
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
      setPayments((current) => [
        payment,
        ...current.filter((item) => item.id !== payment.id),
      ]);

      Alert.alert(
        'Payment request created',
        'Your payment request has been recorded. It remains pending until the hotel verifies payment.',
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
    <>
      <Stack.Screen options={{ title: 'Payment', headerBackTitle: 'Back' }} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>HOTEL BOOKING PLATFORM</Text>
          <Text style={styles.title}>Complete your reservation</Text>
          <Text style={styles.subtitle}>
            Choose how you would like to pay for your booking.
          </Text>
        </View>

        <View style={styles.referenceCard}>
          <Text style={styles.mutedLabel}>BOOKING REFERENCE</Text>
          <Text style={styles.reference}>{reference || 'Unavailable'}</Text>
        </View>

        <Text style={styles.sectionTitle}>Select payment method</Text>

        <Pressable
          style={[
            styles.methodCard,
            selectedMethod === 'PAY_AT_HOTEL' && styles.selectedCard,
          ]}
          onPress={() => setSelectedMethod('PAY_AT_HOTEL')}
        >
          <View style={styles.methodHeading}>
            <Text style={styles.methodTitle}>Pay at Hotel</Text>
            <View
              style={[
                styles.radio,
                selectedMethod === 'PAY_AT_HOTEL' && styles.radioSelected,
              ]}
            />
          </View>
          <Text style={styles.methodDescription}>
            Pay the hotel directly during check-in. Payment remains pending
            until hotel staff verify and record it.
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.methodCard,
            selectedMethod === 'BANK_TRANSFER' && styles.selectedCard,
          ]}
          onPress={() => setSelectedMethod('BANK_TRANSFER')}
        >
          <View style={styles.methodHeading}>
            <Text style={styles.methodTitle}>Bank Transfer</Text>
            <View
              style={[
                styles.radio,
                selectedMethod === 'BANK_TRANSFER' && styles.radioSelected,
              ]}
            />
          </View>
          <Text style={styles.methodDescription}>
            Record your intention to pay by bank transfer. Contact the hotel
            for verified bank details. Payment remains pending until receipt
            is verified.
          </Text>
        </Pressable>

        <Pressable
          style={[styles.primaryButton, submitting && styles.disabledButton]}
          disabled={submitting || !reference}
          onPress={handleInitiatePayment}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>Create Payment Request</Text>
          )}
        </Pressable>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadPayments()}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Payment history</Text>
          <Pressable onPress={() => void loadPayments()}>
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#173D35" style={styles.loader} />
        ) : payments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No payment requests yet</Text>
            <Text style={styles.emptyDescription}>
              Your payment records will appear here after you create a request.
            </Text>
          </View>
        ) : (
          payments.map((payment) => (
            <View key={payment.id} style={styles.paymentCard}>
              <View style={styles.paymentTop}>
                <Text style={styles.paymentMethod}>
                  {formatMethod(payment.method)}
                </Text>
                <Text style={[styles.status, { color: statusColor(payment.status) }]}>
                  {payment.status}
                </Text>
              </View>

              <Text style={styles.amount}>
                {formatMoney(payment.amountMinor, payment.currency)}
              </Text>
              <Text style={styles.paymentReference}>
                Payment reference: {payment.paymentReference}
              </Text>

              {payment.instructions ? (
                <View style={styles.instructions}>
                  <Text style={styles.instructionsTitle}>Instructions</Text>
                  <Text style={styles.instructionsText}>
                    {payment.instructions}
                  </Text>
                </View>
              ) : null}

              <Text style={styles.createdAt}>
                Created: {new Date(payment.createdAt).toLocaleString()}
              </Text>
            </View>
          ))
        )}

        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 22 },
  eyebrow: {
    color: '#16836B',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: { color: '#172B26', fontSize: 26, fontWeight: '800' },
  subtitle: { color: '#687771', fontSize: 14, lineHeight: 21, marginTop: 8 },
  referenceCard: {
    backgroundColor: '#173D35',
    borderRadius: 14,
    padding: 18,
    marginBottom: 26,
  },
  mutedLabel: {
    color: '#B8D0C8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  reference: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 7 },
  sectionTitle: {
    color: '#172B26',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 13,
  },
  methodCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E8E4',
    borderRadius: 13,
    padding: 17,
    marginBottom: 12,
  },
  selectedCard: { borderColor: '#16836B', borderWidth: 2 },
  methodHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  methodTitle: { color: '#172B26', fontSize: 16, fontWeight: '800' },
  methodDescription: {
    color: '#687771',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 9,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#AAB8B1',
  },
  radioSelected: { borderColor: '#16836B', backgroundColor: '#16836B' },
  primaryButton: {
    backgroundColor: '#173D35',
    borderRadius: 12,
    minHeight: 53,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 25,
  },
  disabledButton: { opacity: 0.6 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  errorCard: {
    backgroundColor: '#FFF0F0',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
  },
  errorText: { color: '#A52D2D', fontSize: 13 },
  retryText: { color: '#A52D2D', fontWeight: '800', marginTop: 8 },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refreshText: { color: '#16836B', fontWeight: '700' },
  loader: { marginVertical: 30 },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20 },
  emptyTitle: { color: '#172B26', fontSize: 15, fontWeight: '800' },
  emptyDescription: {
    color: '#687771',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E7ECE9',
  },
  paymentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paymentMethod: { color: '#172B26', fontSize: 15, fontWeight: '800' },
  status: { fontSize: 12, fontWeight: '900' },
  amount: {
    color: '#173D35',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 12,
  },
  paymentReference: { color: '#687771', fontSize: 12, marginTop: 7 },
  instructions: {
    backgroundColor: '#F2F6F4',
    borderRadius: 9,
    padding: 12,
    marginTop: 14,
  },
  instructionsTitle: {
    color: '#173D35',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 5,
  },
  instructionsText: { color: '#52635B', fontSize: 13, lineHeight: 19 },
  createdAt: { color: '#89958F', fontSize: 11, marginTop: 12 },
  backButton: { alignItems: 'center', padding: 15, marginTop: 8 },
  backButtonText: { color: '#173D35', fontSize: 14, fontWeight: '800' },
});
