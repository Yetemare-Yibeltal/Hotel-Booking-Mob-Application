import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { useRouter } from 'expo-router';
import { Booking, cancelMyBooking, getMyBookings } from '../services/booking-api';
import BottomTabBar from '../components/navigation/BottomTabBar';

const COLORS = {
  primary: '#174B3A',
  primaryDark: '#10382C',
  primaryLight: '#E9F1ED',
  gold: '#C49A45',
  background: '#F5F7F5',
  surface: '#FFFFFF',
  text: '#1D2924',
  muted: '#758078',
  border: '#E5EAE6',
  success: '#24835B',
  successLight: '#E9F5EE',
  danger: '#B54747',
  dangerLight: '#FCEEEE',
  warning: '#A87525',
  warningLight: '#FBF3E5',
};

function formatPrice(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency || 'ETB',
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${currency || 'ETB'} ${(amountMinor / 100).toFixed(2)}`;
  }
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
      return COLORS.success;
    case 'CANCELLED':
    case 'REJECTED':
      return COLORS.danger;
    case 'CHECKED_IN':
    case 'CHECKED_OUT':
      return COLORS.primary;
    default:
      return COLORS.warning;
  }
}

function statusBackground(status: string) {
  switch (status.toUpperCase()) {
    case 'CONFIRMED':
      return COLORS.successLight;
    case 'CANCELLED':
    case 'REJECTED':
      return COLORS.dangerLight;
    case 'CHECKED_IN':
    case 'CHECKED_OUT':
      return COLORS.primaryLight;
    default:
      return COLORS.warningLight;
  }
}

export default function MyBookingsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wideLayout = width >= 720;

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancellingReference, setCancellingReference] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');

  const loadBookings = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const result = await getMyBookings();
      setBookings(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your bookings. Please try again.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const counts = useMemo(() => {
    return {
      ALL: bookings.length,
      PENDING: bookings.filter((item) => item.status.toUpperCase() === 'PENDING').length,
      CONFIRMED: bookings.filter((item) => item.status.toUpperCase() === 'CONFIRMED').length,
      COMPLETED: bookings.filter((item) =>
        ['CHECKED_OUT', 'COMPLETED'].includes(item.status.toUpperCase()),
      ).length,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    if (activeFilter === 'ALL') return bookings;

    if (activeFilter === 'COMPLETED') {
      return bookings.filter((item) =>
        ['CHECKED_OUT', 'COMPLETED'].includes(item.status.toUpperCase()),
      );
    }

    return bookings.filter((item) => item.status.toUpperCase() === activeFilter);
  }, [bookings, activeFilter]);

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
              await cancelMyBooking(booking.bookingReference, 'Cancelled by customer');
              await loadBookings(true);
              Alert.alert('Reservation cancelled', 'Your booking has been cancelled.');
            } catch (err) {
              Alert.alert(
                'Cancellation failed',
                err instanceof Error ? err.message : 'The reservation could not be cancelled.',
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
    const isCancelling = cancellingReference === booking.bookingReference;

    const location = [booking.hotel?.city, booking.hotel?.country].filter(Boolean).join(', ');

    return (
      <View key={booking.id} style={[styles.bookingCard, wideLayout && styles.wideBookingCard]}>
        <View style={styles.cardTopAccent} />

        <View style={styles.cardHeader}>
          <View style={styles.hotelIcon}>
            <Text style={styles.hotelIconText}>⌂</Text>
          </View>

          <View style={styles.hotelInfo}>
            <Text style={styles.hotelName}>{booking.hotel?.name || 'Hotel reservation'}</Text>
            <Text style={styles.location}>{location || 'Hotel booking'}</Text>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: statusBackground(status) }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor(status) }]} />
            <Text style={[styles.statusText, { color: statusColor(status) }]}>
              {status.replace(/_/g, ' ')}
            </Text>
          </View>
        </View>

        <View style={styles.referenceBox}>
          <View>
            <Text style={styles.label}>BOOKING REFERENCE</Text>
            <Text style={styles.reference}>{booking.bookingReference}</Text>
          </View>
          <Text style={styles.referenceIcon}>▤</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.dateGrid}>
          <View style={styles.dateBlock}>
            <Text style={styles.dateCaption}>CHECK-IN</Text>
            <Text style={styles.dateValue}>{formatDate(booking.checkInDate)}</Text>
          </View>

          <View style={styles.dateConnector}>
            <Text style={styles.dateConnectorText}>→</Text>
          </View>

          <View style={styles.dateBlock}>
            <Text style={styles.dateCaption}>CHECK-OUT</Text>
            <Text style={styles.dateValue}>{formatDate(booking.checkOutDate)}</Text>
          </View>
        </View>

        <View style={styles.detailSection}>
          <DetailRow label="Room type" value={booking.roomType?.name || 'Room'} symbol="▦" />
          <DetailRow
            label="Rooms and guests"
            value={`${booking.numberOfRooms} room(s) · ${booking.adultCount} adult(s)${
              booking.childCount > 0 ? ` · ${booking.childCount} child(ren)` : ''
            }`}
            symbol="♙"
          />
        </View>

        <View style={styles.totalRow}>
          <View>
            <Text style={styles.totalLabel}>TOTAL BOOKING AMOUNT</Text>
            <Text style={styles.totalAmount}>
              {formatPrice(booking.totalAmountMinor, booking.currency)}
            </Text>
          </View>
          <View style={styles.amountIcon}>
            <Text style={styles.amountIconText}>ETB</Text>
          </View>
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
            <Text style={styles.paymentButtonText}>Continue to payment</Text>
            <Text style={styles.paymentArrow}>→</Text>
          </Pressable>
        )}

        {canCancel && (
          <Pressable
            style={[styles.cancelButton, isCancelling && styles.disabledButton]}
            disabled={isCancelling}
            onPress={() => handleCancel(booking)}
          >
            {isCancelling ? (
              <ActivityIndicator color={COLORS.danger} />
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
        <Pressable
          onPress={() => router.back()}
          style={styles.backButton}
          accessibilityLabel="Go back"
        >
          <Text style={styles.backText}>‹</Text>
        </Pressable>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerEyebrow}>YOUR STAYS</Text>
          <Text style={styles.title}>My Bookings</Text>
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
          <View style={styles.loadingIcon}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
          <Text style={styles.stateTitle}>Loading your stays</Text>
          <Text style={styles.stateText}>Fetching your reservation information...</Text>
        </View>
      ) : error && bookings.length === 0 ? (
        <View style={styles.centerState}>
          <View style={styles.stateIcon}>
            <Text style={styles.stateIconText}>!</Text>
          </View>
          <Text style={styles.errorTitle}>Unable to load bookings</Text>
          <Text style={styles.stateText}>{error}</Text>

          <Pressable style={styles.primaryButton} onPress={() => loadBookings()}>
            <Text style={styles.primaryButtonText}>Try again</Text>
          </Pressable>

          <Pressable onPress={() => router.push('/(tabs)/profile')}>
            <Text style={styles.linkText}>Go to account</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, wideLayout && styles.wideContent]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBookings(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={styles.heroTextArea}>
              <Text style={styles.heroEyebrow}>TRAVEL ORGANIZED</Text>
              <Text style={styles.heroTitle}>Every stay, in one place.</Text>
              <Text style={styles.heroSubtitle}>
                Keep track of your hotel reservations and upcoming stays.
              </Text>
            </View>

            <View style={styles.heroIllustration}>
              <Text style={styles.heroIllustrationText}>⌂</Text>
              <View style={styles.heroGoldDot} />
            </View>

            <View style={styles.heroBottom}>
              <Text style={styles.heroBottomLabel}>TOTAL RESERVATIONS</Text>
              <Text style={styles.heroBottomCount}>{bookings.length}</Text>
            </View>
          </View>

          {error ? <Text style={styles.inlineError}>{error}</Text> : null}

          <View style={styles.summaryHeading}>
            <View>
              <Text style={styles.summaryTitle}>Your reservations</Text>
              <Text style={styles.summarySubtitle}>Review and manage your hotel stays.</Text>
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{filteredBookings.length}</Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}
          >
            {[
              { key: 'ALL', label: 'All', count: counts.ALL },
              { key: 'PENDING', label: 'Pending', count: counts.PENDING },
              {
                key: 'CONFIRMED',
                label: 'Confirmed',
                count: counts.CONFIRMED,
              },
              {
                key: 'COMPLETED',
                label: 'Completed',
                count: counts.COMPLETED,
              },
            ].map((filter) => (
              <Pressable
                key={filter.key}
                onPress={() => setActiveFilter(filter.key)}
                style={[
                  styles.filterButton,
                  activeFilter === filter.key && styles.activeFilterButton,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    activeFilter === filter.key && styles.activeFilterText,
                  ]}
                >
                  {filter.label}
                </Text>
                <Text
                  style={[
                    styles.filterCount,
                    activeFilter === filter.key && styles.activeFilterCount,
                  ]}
                >
                  {filter.count}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {filteredBookings.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconText}>▤</Text>
              </View>

              <Text style={styles.emptyTitle}>
                {bookings.length === 0 ? 'No bookings yet' : 'No reservations in this category'}
              </Text>

              <Text style={styles.stateText}>
                {bookings.length === 0
                  ? 'Your hotel reservations will appear here after you make your first booking.'
                  : 'Try another booking filter to see your reservations.'}
              </Text>

              {bookings.length === 0 ? (
                <Pressable style={styles.primaryButton} onPress={() => router.replace('/')}>
                  <Text style={styles.primaryButtonText}>Explore hotels</Text>
                </Pressable>
              ) : (
                <Pressable style={styles.primaryButton} onPress={() => setActiveFilter('ALL')}>
                  <Text style={styles.primaryButtonText}>View all reservations</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View style={[styles.bookingList, wideLayout && styles.wideBookingList]}>
              {filteredBookings.map(renderBooking)}
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.footerBrand}>HOTEL BOOKING PLATFORM</Text>
            <Text style={styles.footerText}>Your next comfortable stay starts here.</Text>
          </View>
        </ScrollView>
      )}
      <BottomTabBar />
    </SafeAreaView>
  );
}

function DetailRow({ label, value, symbol }: { label: string; value: string; symbol: string }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailSymbol}>
        <Text style={styles.detailSymbolText}>{symbol}</Text>
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 13,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 30,
    lineHeight: 34,
    color: COLORS.primary,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },
  headerEyebrow: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
    color: COLORS.gold,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  refreshButton: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: {
    fontSize: 25,
    color: COLORS.primary,
  },
  content: {
    padding: 18,
    paddingBottom: 110,
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
  },
  wideContent: {
    paddingHorizontal: 28,
  },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 23,
    padding: 21,
    minHeight: 210,
    overflow: 'hidden',
    marginBottom: 27,
  },
  heroTextArea: {
    maxWidth: '80%',
    zIndex: 1,
  },
  heroEyebrow: {
    color: '#DCC38F',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.7,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '900',
    marginTop: 10,
    maxWidth: 280,
  },
  heroSubtitle: {
    color: '#D4E2DA',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
    maxWidth: 290,
  },
  heroIllustration: {
    position: 'absolute',
    right: 18,
    top: 20,
    width: 95,
    height: 95,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  heroIllustrationText: {
    color: '#FFFFFF',
    fontSize: 58,
    fontWeight: '800',
  },
  heroGoldDot: {
    position: 'absolute',
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: COLORS.gold,
    right: 6,
    top: 7,
  },
  heroBottom: {
    position: 'absolute',
    bottom: 18,
    left: 21,
    right: 21,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBottomLabel: {
    color: '#D4E2DA',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroBottomCount: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
  },
  inlineError: {
    color: COLORS.danger,
    backgroundColor: COLORS.dangerLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    fontSize: 12,
  },
  summaryHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },
  summarySubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
  },
  countBadge: {
    minWidth: 38,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '900',
  },
  filterList: {
    gap: 8,
    paddingBottom: 17,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 10,
    gap: 7,
  },
  activeFilterButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  filterCount: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '900',
  },
  activeFilterCount: {
    color: '#DCC38F',
  },
  bookingList: {
    width: '100%',
  },
  wideBookingList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  bookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    width: '100%',
  },
  wideBookingCard: {
    width: '48.5%',
  },
  cardTopAccent: {
    height: 4,
    backgroundColor: COLORS.gold,
    marginHorizontal: -16,
    marginTop: -16,
    marginBottom: 15,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  hotelIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelIconText: {
    color: COLORS.primary,
    fontSize: 26,
    fontWeight: '800',
  },
  hotelInfo: {
    flex: 1,
    minWidth: 0,
  },
  hotelName: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },
  location: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 5,
    flexShrink: 0,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 9,
    fontWeight: '900',
  },
  referenceBox: {
    backgroundColor: '#F6F8F6',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },
  reference: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
    letterSpacing: 0.5,
  },
  referenceIcon: {
    fontSize: 20,
    color: COLORS.gold,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  dateGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFBFA',
    borderRadius: 13,
    padding: 12,
  },
  dateBlock: {
    flex: 1,
  },
  dateCaption: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  dateValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6,
  },
  dateConnector: {
    width: 27,
    alignItems: 'center',
  },
  dateConnectorText: {
    color: COLORS.gold,
    fontSize: 20,
    fontWeight: '900',
  },
  detailSection: {
    marginTop: 14,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  detailSymbol: {
    width: 25,
    alignItems: 'center',
  },
  detailSymbolText: {
    color: COLORS.gold,
    fontSize: 15,
    fontWeight: '900',
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
    marginTop: 3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: COLORS.muted,
    letterSpacing: 0.7,
  },
  totalAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 5,
  },
  amountIcon: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  amountIconText: {
    color: COLORS.warning,
    fontSize: 10,
    fontWeight: '900',
  },
  paymentButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    minHeight: 47,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  paymentButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  paymentArrow: {
    color: '#FFFFFF',
    fontSize: 18,
    marginLeft: 10,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: '#F0CECE',
    backgroundColor: '#FFFDFD',
    borderRadius: 12,
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  cancelButtonText: {
    color: COLORS.danger,
    fontSize: 11,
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
  loadingIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  stateIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stateIconText: {
    color: COLORS.danger,
    fontSize: 28,
    fontWeight: '900',
  },
  stateTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },
  stateText: {
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 9,
    fontSize: 12,
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 5,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 21,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  emptyIconText: {
    color: COLORS.primary,
    fontSize: 30,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginTop: 19,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  linkText: {
    color: COLORS.primary,
    fontWeight: '800',
    marginTop: 16,
    fontSize: 12,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 27,
  },
  footerBrand: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 6,
  },
});
