import React, { useCallback, useEffect, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Booking,
  cancelMyBooking,
  getMyBookings,
} from '../services/booking-api';

function formatPrice(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function statusColor(status: string) {
  switch (status.toUpperCase()) {
    case 'CONFIRMED':
      return '#15803d';
    case 'CANCELLED':
    case 'REJECTED':
      return '#dc2626';
    case 'CHECKED_IN':
    case 'CHECKED_OUT':
      return '#2563eb';
    default:
      return '#b45309';
  }
}

export default function MyBookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancellingReference, setCancellingReference] = useState('');

  const loadBookings = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const result = await getMyBookings();
      setBookings(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your bookings. Please try again.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = (booking: Booking) => {
    Alert.alert(
      'Cancel reservation',
      `Are you sure you want to cancel booking ${booking.bookingReference}?`,
      [
        { text: 'Keep booking', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: async () => {
            setCancellingReference(booking.bookingReference);
            setError('');

            try {
              await cancelMyBooking(
                booking.bookingReference,
                'Cancelled by customer',
              );
              await loadBookings(true);
              Alert.alert('Reservation cancelled', 'Your booking has been cancelled.');
            } catch (err) {
              Alert.alert(
                'Cancellation failed',
                err instanceof Error
                  ? err.message
                  : 'The reservation could not be cancelled.',
              );
            } finally {
              setCancellingReference('');
            }
          },
        },
      ],
    );
  };

  const renderBooking = (booking: Booking) => {
    const status = booking.status.toUpperCase();
    const canCancel = status === 'PENDING' || status === 'CONFIRMED';
    const isCancelling =
      cancellingReference === booking.bookingReference;

    return (
      <View key={booking.id} style={styles.bookingCard}>
        <View style={styles.cardHeader}>
          <View style={styles.hotelInfo}>
            <Text style={styles.hotelName}>
              {booking.hotel?.name || 'Hotel reservation'}
            </Text>
            <Text style={styles.location}>
              {[booking.hotel?.city, booking.hotel?.country]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${statusColor(status)}18` },
            ]}
          >
            <Text style={[styles.statusText, { color: statusColor(status) }]}>
              {status.replace(/_/g, ' ')}
            </Text>
          </View>
        </View>

        <View style={styles.referenceBox}>
          <Text style={styles.label}>BOOKING REFERENCE</Text>
          <Text style={styles.reference}>{booking.bookingReference}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.detailRow}>
          <Text style={styles.label}>Room</Text>
          <Text style={styles.detailValue}>
            {booking.roomType?.name || 'Room'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.label}>Check-in</Text>
          <Text style={styles.detailValue}>
            {formatDate(booking.checkInDate)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.label}>Check-out</Text>
          <Text style={styles.detailValue}>
            {formatDate(booking.checkOutDate)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.label}>Rooms / Guests</Text>
          <Text style={styles.detailValue}>
            {booking.numberOfRooms} room(s) · {booking.adultCount} adult(s)
            {booking.childCount > 0 ? ` · ${booking.childCount} child(ren)` : ''}
          </Text>
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total amount</Text>
          <Text style={styles.totalAmount}>
            {formatPrice(booking.totalAmountMinor, booking.currency)}
          </Text>
        </View>

        {status === 'PENDING' && (
          <Pressable
            style={styles.paymentButton}
            onPress={() =>
              router.push({
                pathname: '/payment/[reference]',
                params: { reference: booking.bookingReference },
              })
            }
          >
            <Text style={styles.paymentButtonText}>Make Payment</Text>
          </Pressable>
        )}

        {canCancel && (
          <Pressable
            style={[
              styles.cancelButton,
              isCancelling && styles.disabledButton,
            ]}
            disabled={isCancelling}
            onPress={() => handleCancel(booking)}
          >
            {isCancelling ? (
              <ActivityIndicator color="#dc2626" />
            ) : (
              <Text style={styles.cancelButtonText}>Cancel reservation</Text>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.title}>My Bookings</Text>
          <Text style={styles.subtitle}>Your reservation history</Text>
        </View>
        <Pressable
          onPress={() => loadBookings(true)}
          style={styles.refreshButton}
          accessibilityLabel="Refresh bookings"
        >
          <Text style={styles.refreshText}>↻</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.stateText}>Loading your bookings...</Text>
        </View>
      ) : error && bookings.length === 0 ? (
        <View style={styles.centerState}>
          <Text style={styles.errorTitle}>Unable to load bookings</Text>
          <Text style={styles.stateText}>{error}</Text>
          <Pressable
            style={styles.primaryButton}
            onPress={() => loadBookings()}
          >
            <Text style={styles.primaryButtonText}>Try again</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/account')}>
            <Text style={styles.linkText}>Go to account</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBookings(true)}
            />
          }
        >
          {error ? <Text style={styles.inlineError}>{error}</Text> : null}

          <View style={styles.summaryRow}>
            <Text style={styles.summaryTitle}>Your reservations</Text>
            <Text style={styles.countText}>{bookings.length} total</Text>
          </View>

          {bookings.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.stateText}>
                Your hotel reservations will appear here after you make a booking.
              </Text>
              <Pressable
                style={styles.primaryButton}
                onPress={() => router.replace('/')}
              >
                <Text style={styles.primaryButtonText}>Explore hotels</Text>
              </Pressable>
            </View>
          ) : (
            bookings.map(renderBooking)
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 30,
    lineHeight: 34,
    color: '#0f172a',
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: {
    fontSize: 25,
    color: '#2563eb',
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  countText: {
    color: '#64748b',
    fontSize: 13,
  },
  bookingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  hotelInfo: {
    flex: 1,
  },
  hotelName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  location: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  referenceBox: {
    backgroundColor: '#f8fafc',
    padding: 11,
    borderRadius: 10,
    marginTop: 16,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  reference: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 11,
    gap: 12,
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 13,
    marginTop: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  paymentButton: {
    backgroundColor: '#173D35',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 15,
  },
  paymentButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 15,
  },
  cancelButtonText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.5,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  stateText: {
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 9,
  },
  errorTitle: {
    color: '#0f172a',
    fontSize: 18,
    fontWeight: '800',
  },
  inlineError: {
    color: '#b91c1c',
    backgroundColor: '#fef2f2',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyTitle: {
    color: '#0f172a',
    fontSize: 18,
    fontWeight: '800',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 18,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  linkText: {
    color: '#2563eb',
    fontWeight: '700',
    marginTop: 16,
  },
});
