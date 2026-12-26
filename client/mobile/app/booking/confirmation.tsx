import { useCallback, useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useBookingDetails } from '../../src/features/bookings/bookings.hooks';

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('en', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}


function getStayNights(checkIn: string, checkOut: string): number | null {
  const start = new Date(`${checkIn.slice(0, 10)}T00:00:00.000Z`);
  const end = new Date(`${checkOut.slice(0, 10)}T00:00:00.000Z`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }

  const difference = end.getTime() - start.getTime();

  if (difference <= 0 || difference % 86400000 !== 0) {
    return null;
  }

  return difference / 86400000;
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
    case 'CONFIRMED':
      return '#047857';
    case 'CANCELLED':
      return '#B91C1C';
    case 'PENDING':
      return '#B45309';
    default:
      return '#475569';
  }
}

export default function BookingConfirmationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const bookingReference = getParam(params.bookingReference);

  const { booking, loading, error, fetchBooking } = useBookingDetails(bookingReference);

  const loadBooking = useCallback(() => {
    if (bookingReference.trim()) {
      void fetchBooking().catch(() => undefined);
    }
  }, [bookingReference, fetchBooking]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  if (!bookingReference.trim()) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Booking reference missing</Text>
        <Text style={styles.message}>
          We could not identify your reservation. Open your bookings to check your reservation
          history.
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

  if (loading && !booking) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0F766E" />
        <Text style={styles.message}>Retrieving your reservation...</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={styles.centered}>
        <View style={styles.errorIcon}>
          <Text style={styles.errorIconText}>!</Text>
        </View>

        <Text style={styles.errorTitle}>Unable to retrieve confirmation</Text>

        <Text style={styles.message}>
          {error ?? 'Your booking details could not be retrieved.'}
        </Text>

        <Pressable style={styles.primaryButton} onPress={loadBooking} disabled={loading}>
          <Text style={styles.primaryButtonText}>{loading ? 'Loading...' : 'Try again'}</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.replace('/(tabs)/bookings' as never)}
        >
          <Text style={styles.secondaryButtonText}>My bookings</Text>
        </Pressable>
      </View>
    );
  }

  const statusColor = getStatusColor(booking.status);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.successHeader}>
        <View style={styles.successIcon}>
          <Text style={styles.successIconText}>✓</Text>
        </View>

        <Text style={styles.eyebrow}>HOTEL BOOKING</Text>
        <Text style={styles.title}>Reservation created</Text>

        <Text style={styles.subtitle}>
          Your booking request has been successfully submitted. Keep your booking reference for
          future communication.
        </Text>
      </View>

      <View style={styles.referenceCard}>
        <Text style={styles.referenceLabel}>BOOKING REFERENCE</Text>
        <Text selectable style={styles.referenceValue}>
          {booking.bookingReference}
        </Text>

        <View style={[styles.statusBadge, { backgroundColor: `${statusColor}15` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {booking.status.replaceAll('_', ' ')}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Hotel information</Text>

        <Text style={styles.hotelName}>{booking.hotel.name}</Text>

        {booking.hotel.city || booking.hotel.country ? (
          <Text style={styles.location}>
            {[booking.hotel.city, booking.hotel.country].filter(Boolean).join(', ')}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Room information</Text>
        <Text style={styles.roomName}>{booking.roomType.name}</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Rooms reserved</Text>
          <Text style={styles.detailValue}>{booking.numberOfRooms}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Adults</Text>
          <Text style={styles.detailValue}>{booking.adultCount}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Children</Text>
          <Text style={styles.detailValue}>{booking.childCount}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Stay details</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Check-in</Text>
          <Text style={styles.detailValue}>{formatDate(booking.checkInDate)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Check-out</Text>
          <Text style={styles.detailValue}>{formatDate(booking.checkOutDate)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Length of stay</Text>
          <Text style={styles.detailValue}>
            {(() => {
              const nights = getStayNights(booking.checkInDate, booking.checkOutDate);
              return nights === null ? 'Not available' : `${nights} ${nights === 1 ? 'night' : 'nights'}`;
            })()}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Booking date</Text>
          <Text style={styles.detailValue}>{formatDate(booking.createdAt)}</Text>
        </View>

        {booking.specialRequests ? (
          <>
            <View style={styles.divider} />
            <Text style={styles.detailLabel}>Special requests</Text>
            <Text style={styles.requestText}>{booking.specialRequests}</Text>
          </>
        ) : null}
      </View>

      <View style={styles.priceCard}>
        <Text style={styles.sectionTitle}>Booking amount</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Price per night</Text>
          <Text style={styles.detailValue}>
            {formatPrice(booking.nightlyRateMinor, booking.currency)}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Number of rooms</Text>
          <Text style={styles.detailValue}>{booking.numberOfRooms}</Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.totalLabel}>Total booking amount</Text>
        <Text style={styles.totalAmount}>
          {formatPrice(booking.totalAmountMinor, booking.currency)}
        </Text>
      </View>

      {booking.status === 'PENDING' ? (
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Payment and confirmation</Text>
          <Text style={styles.noticeText}>
            Your reservation is currently pending. Payment has not been confirmed by this booking
            step. Continue to the payment process when it becomes available.
          </Text>
        </View>
      ) : null}

      {booking.status === 'PENDING' ? (
        <Pressable
          style={styles.primaryButton}
          onPress={() =>
            router.push({
              pathname: '/booking/payment',
              params: {
                bookingReference: booking.bookingReference,
                hotelSlug: booking.hotel.slug,
              },
            } as never)
          }
        >
          <Text style={styles.primaryButtonText}>Continue to payment</Text>
        </Pressable>
      ) : null}

      <Pressable
        style={styles.primaryButton}
        onPress={() => router.replace('/(tabs)/bookings' as never)}
      >
        <Text style={styles.primaryButtonText}>View my bookings</Text>
      </Pressable>

      <Pressable
        style={styles.secondaryButton}
        onPress={() => router.replace('/(tabs)/explore' as never)}
      >
        <Text style={styles.secondaryButtonText}>Explore more hotels</Text>
      </Pressable>

      <Text style={styles.footerNote}>
        Save your booking reference. You may need it when contacting the hotel or checking your
        reservation.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 48,
  },
  centered: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 26,
  },
  successHeader: {
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: 8,
  },
  successIcon: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: '#CCFBF1',
    borderWidth: 6,
    borderColor: '#E6FFFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successIconText: {
    color: '#0F766E',
    fontSize: 39,
    fontWeight: '900',
  },
  eyebrow: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  title: {
    color: '#0F172A',
    fontSize: 27,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 9,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 11,
  },
  referenceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    marginTop: 26,
    borderWidth: 1,
    borderColor: '#99F6E4',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 13,
    elevation: 3,
  },
  referenceLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.7,
  },
  referenceValue: {
    color: '#0F172A',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginTop: 12,
    textAlign: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 30,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 16,
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 19,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 9,
    elevation: 2,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 15,
    letterSpacing: -0.2,
  },
  hotelName: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '900',
  },
  location: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  roomName: {
    color: '#0F766E',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 9,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
  },
  detailLabel: {
    color: '#64748B',
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  detailValue: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
    flex: 1.5,
    textAlign: 'right',
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  requestText: {
    color: '#334155',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },
  priceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#99F6E4',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  totalLabel: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '800',
  },
  totalAmount: {
    color: '#0F766E',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 7,
    letterSpacing: -0.5,
  },
  noticeCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 18,
    marginTop: 18,
  },
  noticeTitle: {
    color: '#92400E',
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 8,
  },
  noticeText: {
    color: '#78350F',
    fontSize: 12,
    lineHeight: 21,
  },
  primaryButton: {
    backgroundColor: '#0F766E',
    minHeight: 54,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 20,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.17,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  secondaryButton: {
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 9,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    backgroundColor: '#F0FDFA',
  },
  secondaryButtonText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '900',
  },
  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  errorIconText: {
    color: '#B91C1C',
    fontSize: 32,
    fontWeight: '900',
  },
  errorTitle: {
    color: '#991B1B',
    fontSize: 20,
    fontWeight: '900',
    textAlign: 'center',
  },
  message: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 13,
  },
  footerNote: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 21,
    paddingHorizontal: 12,
  },
});
