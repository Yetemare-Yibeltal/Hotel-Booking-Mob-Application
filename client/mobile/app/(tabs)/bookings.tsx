import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useBookings } from '../../src/features/bookings/bookings.hooks';
import type { BookingStatus } from '../../src/features/bookings/bookings.types';

const COLORS = {
  background: '#F4F7F5',
  surface: '#FFFFFF',
  primary: '#173F35',
  primaryLight: '#E8F1ED',
  text: '#18231F',
  muted: '#78847E',
  border: '#E7ECE9',
  success: '#18794E',
  successBg: '#E8F5EE',
  warning: '#A15C00',
  warningBg: '#FFF3DC',
  danger: '#B42318',
  dangerBg: '#FDECEA',
  blue: '#245EA8',
  blueBg: '#EAF2FC',
};

function formatDate(value: string): string {
  if (!value) return 'Date unavailable';

  const datePart = value.split('T')[0];
  const parts = datePart.split('-');

  if (parts.length === 3) {
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatAmount(amountMinor: number, currency: string): string {
  const amount = Number(amountMinor);

  if (!Number.isFinite(amount)) return 'Amount unavailable';

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: 2,
    }).format(amount / 100);
  } catch {
    return `${currency || ''} ${(amount / 100).toFixed(2)}`;
  }
}

function getStatusStyle(status: BookingStatus) {
  switch (status) {
    case 'CONFIRMED':
      return { backgroundColor: COLORS.successBg, color: COLORS.success };
    case 'PENDING':
      return { backgroundColor: COLORS.warningBg, color: COLORS.warning };
    case 'CANCELLED':
      return { backgroundColor: COLORS.dangerBg, color: COLORS.danger };
    case 'CHECKED_IN':
      return { backgroundColor: COLORS.blueBg, color: COLORS.blue };
    case 'CHECKED_OUT':
      return { backgroundColor: COLORS.primaryLight, color: COLORS.primary };
    case 'NO_SHOW':
      return { backgroundColor: COLORS.dangerBg, color: COLORS.danger };
    default:
      return { backgroundColor: COLORS.primaryLight, color: COLORS.primary };
  }
}

function getStatusLabel(status: BookingStatus): string {
  return status.replaceAll('_', ' ');
}

export default function BookingsScreen() {
  const router = useRouter();

  const { bookings, loading, error, fetchBookings } = useBookings();

  useFocusEffect(
    useCallback(() => {
      fetchBookings().catch(() => undefined);
    }, [fetchBookings]),
  );

  const handleRefresh = useCallback(() => {
    fetchBookings().catch(() => undefined);
  }, [fetchBookings]);

  const openBooking = useCallback(
    (bookingReference: string) => {
      router.push({
        pathname: '/booking/[bookingId]' as never,
        params: { bookingId: bookingReference },
      } as never);
    },
    [router],
  );

  const openExplore = useCallback(() => {
    router.push('/(tabs)/explore' as never);
  }, [router]);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && bookings.length > 0}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>YOUR TRAVEL JOURNEY</Text>
          <Text style={styles.title}>My Bookings</Text>
          <Text style={styles.subtitle}>View and manage your hotel reservations.</Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{bookings.length}</Text>
            <Text style={styles.summaryLabel}>Total bookings</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>
              {
                bookings.filter(
                  (booking) => booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN',
                ).length
              }
            </Text>
            <Text style={styles.summaryLabel}>Active stays</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Reservation history</Text>
          <Text style={styles.bookingCount}>
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
          </Text>
        </View>

        {loading && bookings.length === 0 ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateTitle}>Loading your bookings</Text>
            <Text style={styles.stateMessage}>
              Please wait while we retrieve your reservations.
            </Text>
          </View>
        ) : error && bookings.length === 0 ? (
          <View style={styles.stateContainer}>
            <View style={styles.stateIcon}>
              <Text style={styles.stateIconText}>!</Text>
            </View>
            <Text style={styles.stateTitle}>Unable to load bookings</Text>
            <Text style={styles.stateMessage}>{error}</Text>
            <Pressable style={styles.primaryButton} onPress={handleRefresh}>
              <Text style={styles.primaryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : bookings.length === 0 ? (
          <View style={styles.stateContainer}>
            <View style={styles.emptyIcon}>
              <Text style={styles.emptyIconText}>⌂</Text>
            </View>
            <Text style={styles.stateTitle}>No bookings yet</Text>
            <Text style={styles.stateMessage}>
              Your hotel reservations will appear here after you make a booking.
            </Text>
            <Pressable style={styles.primaryButton} onPress={openExplore}>
              <Text style={styles.primaryButtonText}>Explore hotels</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.bookingList}>
            {bookings.map((booking) => {
              const statusStyle = getStatusStyle(booking.status);

              return (
                <Pressable
                  key={booking.id}
                  style={({ pressed }) => [styles.bookingCard, pressed && styles.cardPressed]}
                  onPress={() => openBooking(booking.bookingReference)}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.hotelInfo}>
                      <Text style={styles.hotelName} numberOfLines={2}>
                        {booking.hotel?.name || 'Hotel reservation'}
                      </Text>

                      <Text style={styles.hotelLocation} numberOfLines={1}>
                        {[booking.hotel?.city, booking.hotel?.country].filter(Boolean).join(', ') ||
                          'Location unavailable'}
                      </Text>
                    </View>

                    <View
                      style={[styles.statusBadge, { backgroundColor: statusStyle.backgroundColor }]}
                    >
                      <Text style={[styles.statusText, { color: statusStyle.color }]}>
                        {getStatusLabel(booking.status)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.referenceContainer}>
                    <Text style={styles.referenceLabel}>BOOKING REFERENCE</Text>
                    <Text style={styles.referenceValue}>{booking.bookingReference}</Text>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.stayRow}>
                    <View style={styles.stayColumn}>
                      <Text style={styles.detailLabel}>CHECK-IN</Text>
                      <Text style={styles.detailValue}>{formatDate(booking.checkInDate)}</Text>
                    </View>

                    <View style={styles.dateArrow}>
                      <Text style={styles.dateArrowText}>→</Text>
                    </View>

                    <View style={styles.stayColumn}>
                      <Text style={styles.detailLabel}>CHECK-OUT</Text>
                      <Text style={styles.detailValue}>{formatDate(booking.checkOutDate)}</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.cardBottom}>
                    <View>
                      <Text style={styles.detailLabel}>ROOM TYPE</Text>
                      <Text style={styles.roomName} numberOfLines={1}>
                        {booking.roomType?.name || 'Room'}
                      </Text>
                      <Text style={styles.guestText}>
                        {booking.numberOfRooms} {booking.numberOfRooms === 1 ? 'room' : 'rooms'}
                        {' · '}
                        {booking.adultCount + booking.childCount}{' '}
                        {booking.adultCount + booking.childCount === 1 ? 'guest' : 'guests'}
                      </Text>
                    </View>

                    <View style={styles.amountContainer}>
                      <Text style={styles.detailLabel}>TOTAL AMOUNT</Text>
                      <Text style={styles.amountValue}>
                        {formatAmount(booking.totalAmountMinor, booking.currency)}
                      </Text>
                      <Text style={styles.viewDetails}>View details →</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {error && bookings.length > 0 ? (
          <Text style={styles.refreshError}>
            Could not refresh your bookings. Showing previously loaded data.
          </Text>
        ) : null}

        <Text style={styles.footerNote}>
          Booking information is retrieved securely from your account.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 125,
  },
  header: {
    marginBottom: 30,
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    marginBottom: 10,
  },
  title: {
    color: COLORS.text,
    fontSize: 33,
    fontWeight: '800',
    letterSpacing: -0.9,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 30,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.055,
    shadowRadius: 12,
    elevation: 2,
  },
  summaryNumber: {
    color: COLORS.primary,
    fontSize: 27,
    fontWeight: '800',
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 17,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '700',
  },
  bookingCount: {
    color: COLORS.muted,
    fontSize: 12,
  },
  bookingList: {
    gap: 16,
  },
  bookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  hotelInfo: {
    flex: 1,
  },
  hotelName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 25,
  },
  hotelLocation: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 6,
  },
  statusBadge: {
    borderRadius: 22,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  referenceContainer: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 15,
    marginTop: 20,
  },
  referenceLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  referenceValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 6,
    letterSpacing: 0.4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 19,
  },
  stayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stayColumn: {
    flex: 1,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginBottom: 7,
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  dateArrow: {
    paddingHorizontal: 12,
  },
  dateArrowText: {
    color: COLORS.primary,
    fontSize: 21,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
  },
  roomName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    maxWidth: 145,
  },
  guestText: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 6,
  },
  amountContainer: {
    alignItems: 'flex-end',
    flexShrink: 1,
  },
  amountValue: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  viewDetails: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 7,
  },
  stateContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 25,
    paddingVertical: 40,
    alignItems: 'center',
  },
  stateIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.dangerBg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },
  stateIconText: {
    color: COLORS.danger,
    fontSize: 25,
    fontWeight: '800',
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 17,
  },
  emptyIconText: {
    color: COLORS.primary,
    fontSize: 30,
    fontWeight: '700',
  },
  stateTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateMessage: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 9,
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    paddingHorizontal: 27,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  refreshError: {
    color: COLORS.danger,
    fontSize: 12,
    marginTop: 14,
    textAlign: 'center',
  },
  footerNote: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 27,
  },
});
