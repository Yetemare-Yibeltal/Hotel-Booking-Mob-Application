import React, { useCallback, useEffect, useState } from 'react';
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
import { useBookingDetails } from '../../src/features/bookings/bookings.hooks';
import { cancelMyBooking } from '../../src/features/bookings/bookings.api';

const COLORS = {
  background: '#F7F8FA',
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

function formatDate(value?: string | null): string {
  if (!value) return 'Not available';

  const datePart = value.split('T')[0];
  const parts = datePart.split('-');

  if (parts.length === 3) {
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));

    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}


function getStayNights(checkIn: string, checkOut: string): number | null {
  const start = new Date(`${checkIn.slice(0, 10)}T00:00:00.000Z`);
  const end = new Date(`${checkOut.slice(0, 10)}T00:00:00.000Z`);
  const difference = end.getTime() - start.getTime();

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    difference <= 0 ||
    difference % 86400000 !== 0
  ) {
    return null;
  }

  return difference / 86400000;
}

function formatAmount(amountMinor: number, currency: string): string {
  const amount = Number(amountMinor);

  if (!Number.isFinite(amount)) return 'Not available';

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

function getStatusAppearance(status: string) {
  switch (status) {
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        background: COLORS.successBg,
        foreground: COLORS.success,
        description: 'Your reservation has been confirmed.',
      };

    case 'PENDING':
      return {
        label: 'Pending',
        background: COLORS.warningBg,
        foreground: COLORS.warning,
        description: 'Your reservation is awaiting confirmation.',
      };

    case 'CANCELLED':
      return {
        label: 'Cancelled',
        background: COLORS.dangerBg,
        foreground: COLORS.danger,
        description: 'This reservation has been cancelled.',
      };

    case 'CHECKED_IN':
      return {
        label: 'Checked in',
        background: COLORS.blueBg,
        foreground: COLORS.blue,
        description: 'Your stay is currently in progress.',
      };

    case 'COMPLETED':
    case 'CHECKED_OUT':
      return {
        label: 'Completed',
        background: COLORS.primaryLight,
        foreground: COLORS.primary,
        description: 'This reservation has been completed.',
      };

    case 'REJECTED':
      return {
        label: 'Rejected',
        background: COLORS.dangerBg,
        foreground: COLORS.danger,
        description: 'This reservation was rejected.',
      };

    case 'NO_SHOW':
      return {
        label: 'No show',
        background: COLORS.dangerBg,
        foreground: COLORS.danger,
        description: 'The reservation was marked as a no-show.',
      };

    default:
      return {
        label: status.replaceAll('_', ' '),
        background: COLORS.primaryLight,
        foreground: COLORS.primary,
        description: 'See your reservation information below.',
      };
  }
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function BookingDetailsScreen() {
  const router = useRouter();

  const params = useLocalSearchParams<{
    bookingId?: string | string[];
  }>();

  const bookingReference = Array.isArray(params.bookingId) ? params.bookingId[0] : params.bookingId;

  const { booking, loading, error, fetchBooking } = useBookingDetails(bookingReference ?? '');

  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!bookingReference?.trim()) return;

    fetchBooking().catch(() => undefined);
  }, [bookingReference, fetchBooking]);

  const handleRetry = useCallback(() => {
    fetchBooking().catch(() => undefined);
  }, [fetchBooking]);

  const performCancellation = useCallback(async () => {
    if (!booking || cancelling) return;

    setCancelling(true);

    try {
      await cancelMyBooking(booking.bookingReference, {});
      await fetchBooking();

      Alert.alert('Booking cancelled', 'Your reservation has been successfully cancelled.');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to cancel this reservation. Please try again.';

      Alert.alert(
        'Cancellation unsuccessful',
        `${message}\n\nYour reservation details will be refreshed.`,
        [
          {
            text: 'OK',
            onPress: () => {
              fetchBooking().catch(() => undefined);
            },
          },
        ],
      );
    } finally {
      setCancelling(false);
    }
  }, [booking, cancelling, fetchBooking]);

  const handleCancel = useCallback(() => {
    if (!booking || cancelling) return;

    Alert.alert(
      'Cancel reservation?',
      `Are you sure you want to cancel booking ${booking.bookingReference}? This action cannot be undone.`,
      [
        {
          text: 'Keep booking',
          style: 'cancel',
        },
        {
          text: 'Yes, cancel booking',
          style: 'destructive',
          onPress: () => {
            performCancellation().catch(() => undefined);
          },
        },
      ],
    );
  }, [booking, cancelling, performCancellation]);

  if (!bookingReference?.trim()) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>Booking reference missing</Text>
        <Text style={styles.stateMessage}>
          We could not identify the reservation you requested.
        </Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  if (loading && !booking) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.stateTitle}>Loading reservation</Text>
        <Text style={styles.stateMessage}>Retrieving your booking information securely.</Text>
      </View>
    );
  }

  if (error && !booking) {
    return (
      <View style={styles.centerState}>
        <View style={styles.errorIcon}>
          <Text style={styles.errorIconText}>!</Text>
        </View>
        <Text style={styles.stateTitle}>Unable to load reservation</Text>
        <Text style={styles.stateMessage}>{error}</Text>

        <Pressable style={styles.primaryButton} onPress={handleRetry}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  if (!booking) return null;

  const status = String(booking.status);
  const statusAppearance = getStatusAppearance(status);

  const canCancel = status === 'PENDING' || status === 'CONFIRMED';

  const totalGuests = booking.adultCount + booking.childCount;
  const stayNights = getStayNights(booking.checkInDate, booking.checkOutDate);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>←</Text>
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>RESERVATION DETAILS</Text>
            <Text style={styles.title}>Your Booking</Text>
          </View>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View>
              <Text style={styles.statusLabel}>BOOKING STATUS</Text>
              <Text style={[styles.statusValue, { color: statusAppearance.foreground }]}>
                {statusAppearance.label}
              </Text>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: statusAppearance.background }]}>
              <Text style={[styles.statusBadgeText, { color: statusAppearance.foreground }]}>
                {statusAppearance.label}
              </Text>
            </View>
          </View>

          <Text style={styles.statusDescription}>{statusAppearance.description}</Text>

          {status === 'PENDING' ? (
            <Text style={styles.pendingNote}>
              Your booking is not a confirmed or paid reservation yet.
            </Text>
          ) : null}
        </View>

        {status === "COMPLETED" ? (
          <Pressable
            onPress={() => router.push({
              pathname: "/reviews/create",
              params: {
                bookingId: booking.id,
                hotelName: booking.hotel?.name || "",
              },
            })}
            style={{
              backgroundColor: "#FFF8EC",
              borderColor: "#E8D3AF",
              borderWidth: 1,
              borderRadius: 16,
              padding: 17,
              marginBottom: 20,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={{ color: "#79501F", fontSize: 15, fontWeight: "800" }}>
                Share your experience
              </Text>
              <Text style={{ color: "#8A7659", fontSize: 12, marginTop: 5, lineHeight: 18 }}>
                Your stay is complete. Tell others about your experience.
              </Text>
            </View>
            <Text style={{ color: "#A66C25", fontSize: 25 }}>★ →</Text>
          </Pressable>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reservation reference</Text>

          <View style={styles.referenceCard}>
            <Text style={styles.referenceLabel}>BOOKING NUMBER</Text>
            <Text style={styles.referenceValue}>{booking.bookingReference}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hotel information</Text>

          <View style={styles.card}>
            <Text style={styles.hotelName}>{booking.hotel?.name || 'Hotel reservation'}</Text>

            <Text style={styles.location}>
              {[booking.hotel?.city, booking.hotel?.country].filter(Boolean).join(', ') ||
                'Location unavailable'}
            </Text>

            <View style={styles.divider} />

            <DetailRow label="Hotel reference" value={booking.hotel?.slug || 'Not available'} />

            <DetailRow label="Room type" value={booking.roomType?.name || 'Not available'} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your stay</Text>

          <View style={styles.card}>
            <View style={styles.dateCardRow}>
              <View style={styles.dateBox}>
                <Text style={styles.dateLabel}>CHECK-IN</Text>
                <Text style={styles.dateValue}>{formatDate(booking.checkInDate)}</Text>
              </View>

              <View style={styles.dateBox}>
                <Text style={styles.dateLabel}>CHECK-OUT</Text>
                <Text style={styles.dateValue}>{formatDate(booking.checkOutDate)}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <DetailRow label="Number of rooms" value={`${booking.numberOfRooms}`} />

            <DetailRow label="Adults" value={`${booking.adultCount}`} />

            <DetailRow label="Children" value={`${booking.childCount}`} />

            <DetailRow label="Total guests" value={`${totalGuests}`} />

            <DetailRow
              label="Length of stay"
              value={
                stayNights === null
                  ? 'Not available'
                  : `${stayNights} ${stayNights === 1 ? 'night' : 'nights'}`
              }
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment summary</Text>

          <View style={styles.card}>
            <DetailRow
              label="Nightly rate (per room)"
              value={formatAmount(booking.nightlyRateMinor, booking.currency)}
            />

            <DetailRow
              label="Rooms × nights"
              value={`${booking.numberOfRooms} × ${stayNights ?? '—'}`}
            />

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <View>
                <Text style={styles.totalLabel}>Total for all rooms</Text>
                <Text style={styles.totalHint}>For your complete stay</Text>
              </View>

              <Text style={styles.totalAmount}>
                {formatAmount(booking.totalAmountMinor, booking.currency)}
              </Text>
            </View>
          </View>
        </View>

        {booking.specialRequests ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Special requests</Text>

            <View style={styles.card}>
              <Text style={styles.requestText}>{booking.specialRequests}</Text>
            </View>
          </View>
        ) : null}

        {booking.cancellationReason ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cancellation information</Text>

            <View style={styles.card}>
              <Text style={styles.detailLabel}>CANCELLATION REASON</Text>
              <Text style={styles.requestText}>{booking.cancellationReason}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          {canCancel ? (
            <Pressable
              style={[styles.cancelButton, cancelling && styles.disabledButton]}
              onPress={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <ActivityIndicator color={COLORS.danger} />
              ) : (
                <Text style={styles.cancelButtonText}>Cancel reservation</Text>
              )}
            </Pressable>
          ) : null}

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.replace('/(tabs)/bookings' as never)}
          >
            <Text style={styles.secondaryButtonText}>Back to my bookings</Text>
          </Pressable>
        </View>

        <Text style={styles.footerNote}>
          Your reservation information is retrieved from the hotel booking platform.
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
    paddingTop: 18,
    paddingBottom: 48,
    gap: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    gap: 14,
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#14251D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  backButtonText: {
    color: COLORS.primary,
    fontSize: 25,
    fontWeight: '600',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  statusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    marginBottom: 27,
    shadowColor: '#14251D',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 14,
    elevation: 3,
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  statusValue: {
    fontSize: 23,
    fontWeight: '800',
    marginTop: 7,
    letterSpacing: -0.4,
  },
  statusBadge: {
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusDescription: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 15,
    lineHeight: 21,
  },
  pendingNote: {
    color: COLORS.warning,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 10,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 13,
    letterSpacing: -0.2,
  },
  referenceCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 19,
    padding: 21,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  referenceLabel: {
    color: '#D0E4DA',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  referenceValue: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 11,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 19,
    shadowColor: '#14251D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.045,
    shadowRadius: 11,
    elevation: 2,
  },
  hotelName: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  location: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 6,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    marginVertical: 9,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
    lineHeight: 19,
  },
  dateCardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateBox: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  dateValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 3,
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  totalHint: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },
  totalAmount: {
    color: COLORS.primary,
    fontSize: 21,
    fontWeight: '900',
    flexShrink: 1,
    textAlign: 'right',
  },
  requestText: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 23,
  },
  actions: {
    gap: 13,
    marginTop: 8,
  },
  cancelButton: {
    minHeight: 53,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: '#F4C7C3',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  cancelButtonText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.55,
  },
  secondaryButton: {
    minHeight: 53,
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  primaryButton: {
    minHeight: 46,
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  stateTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 17,
  },
  stateMessage: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 9,
    marginBottom: 17,
  },
  errorIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorIconText: {
    color: COLORS.danger,
    fontSize: 25,
    fontWeight: '800',
  },
  footerNote: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 25,
    paddingHorizontal: 12,
  },
});
