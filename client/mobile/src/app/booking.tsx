import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { createBooking, type Booking } from '../services/booking-api';
import { getCurrentUser } from '../services/auth-api';
import BottomTabBar from '../components/navigation/BottomTabBar';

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
};

function localDate(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function nightsBetween(checkIn: string, checkOut: string): number {
  return (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / 86400000;
}

function formatPrice(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'ETB',
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency || 'ETB'}`;
  }
}

export default function BookingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;

  const params = useLocalSearchParams<{
    slug: string;
    hotelName: string;
    roomTypeId: string;
    roomName: string;
    priceMinor: string;
    currency: string;
    maxGuests: string;
  }>();

  const slug = typeof params.slug === 'string' ? params.slug : '';
  const hotelName = typeof params.hotelName === 'string' ? params.hotelName : 'Hotel';
  const roomTypeId = typeof params.roomTypeId === 'string' ? params.roomTypeId : '';
  const roomName = typeof params.roomName === 'string' ? params.roomName : 'Room';
  const priceMinor = Number(params.priceMinor);
  const currency = typeof params.currency === 'string' ? params.currency : 'ETB';
  const maxGuests = Number(params.maxGuests) || 1;

  const [checkIn, setCheckIn] = useState(localDate(1));
  const [checkOut, setCheckOut] = useState(localDate(2));
  const [rooms, setRooms] = useState('1');
  const [adults, setAdults] = useState('1');
  const [children, setChildren] = useState('0');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const roomCount = Number(rooms);
  const adultCount = Number(adults);
  const childCount = Number(children);

  const nights = validDate(checkIn) && validDate(checkOut) ? nightsBetween(checkIn, checkOut) : 0;

  const validPrice = Number.isSafeInteger(priceMinor) && priceMinor >= 0;

  const estimatedTotal =
    validPrice && Number.isSafeInteger(roomCount) && roomCount > 0 && nights > 0
      ? priceMinor * roomCount * nights
      : 0;

  const updateCounter = (
    value: string,
    setter: (next: string) => void,
    delta: number,
    minimum: number,
    maximum: number,
  ) => {
    const current = Number(value);
    const safeCurrent = Number.isInteger(current) ? current : minimum;
    setter(String(Math.max(minimum, Math.min(maximum, safeCurrent + delta))));
  };

  const handleBooking = async () => {
    if (!slug || !roomTypeId) {
      Alert.alert('Booking unavailable', 'The hotel or room information is incomplete.');
      return;
    }

    if (!validPrice) {
      Alert.alert(
        'Price unavailable',
        'The room price is invalid. Please return to the hotel and select a room again.',
      );
      return;
    }

    if (!validDate(checkIn) || !validDate(checkOut)) {
      Alert.alert('Invalid dates', 'Enter dates in YYYY-MM-DD format.');
      return;
    }

    if (checkIn < localDate(0) || checkOut <= checkIn) {
      Alert.alert('Invalid stay', 'Check-in cannot be in the past, and check-out must be later.');
      return;
    }

    if (
      !Number.isInteger(roomCount) ||
      roomCount < 1 ||
      roomCount > 20 ||
      !Number.isInteger(adultCount) ||
      adultCount < 1 ||
      adultCount > 50 ||
      !Number.isInteger(childCount) ||
      childCount < 0 ||
      childCount > 50
    ) {
      Alert.alert('Invalid guests', 'Please enter valid room and guest numbers.');
      return;
    }

    if (adultCount + childCount > maxGuests * roomCount) {
      Alert.alert(
        'Room capacity exceeded',
        `This room type accommodates up to ${maxGuests} guests per room.`,
      );
      return;
    }

    if (specialRequests.length > 1000) {
      Alert.alert('Request too long', 'Special requests must be under 1000 characters.');
      return;
    }

    setSubmitting(true);

    try {
      await getCurrentUser();

      const result = await createBooking(slug, {
        roomTypeId,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        numberOfRooms: roomCount,
        adultCount,
        childCount,
        specialRequests: specialRequests.trim() || undefined,
      });

      setBooking(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create your booking.';

      if (
        message.toLowerCase().includes('sign in') ||
        message.toLowerCase().includes('session has expired') ||
        message.toLowerCase().includes('unauthorized')
      ) {
        Alert.alert('Sign in required', 'Please sign in to your customer account before booking.', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign in',
            onPress: () => router.push('/(tabs)/profile'),
          },
        ]);
      } else {
        Alert.alert('Booking unsuccessful', message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (booking) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />

        <ScrollView
          contentContainerStyle={styles.confirmationScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.confirmation, isWide && styles.confirmationWide]}>
            <View style={styles.successIconContainer}>
              <Text style={styles.successIcon}>✓</Text>
            </View>

            <Text style={styles.successEyebrow}>RESERVATION SUBMITTED</Text>
            <Text style={styles.successTitle}>Booking received!</Text>
            <Text style={styles.successSubtitle}>
              Your reservation has been created successfully.
            </Text>

            <View style={styles.confirmationCard}>
              <Text style={styles.label}>BOOKING REFERENCE</Text>
              <Text selectable style={styles.reference}>
                {booking.bookingReference}
              </Text>

              <View style={styles.separator} />

              <SummaryRow label="Hotel" value={booking.hotel?.name || hotelName} />
              <SummaryRow label="Room" value={booking.roomType?.name || roomName} />
              <SummaryRow label="Check-in" value={checkIn} />
              <SummaryRow label="Check-out" value={checkOut} />
              <SummaryRow label="Rooms" value={String(booking.numberOfRooms)} />
              <SummaryRow label="Status" value={booking.status} />

              <View style={styles.separator} />

              <SummaryRow
                label="Total"
                value={formatPrice(booking.totalAmountMinor, booking.currency || currency)}
                strong
              />
            </View>

            <View style={styles.confirmationNotice}>
              <Text style={styles.noticeIcon}>i</Text>
              <Text style={styles.confirmationNote}>
                Keep your booking reference. Your reservation status and payment instructions will
                be available through your account.
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.primaryButton, pressed && styles.buttonPressed]}
              onPress={() => router.replace('/(tabs)/profile')}
            >
              <Text style={styles.primaryButtonText}>Go to my account</Text>
              <Text style={styles.buttonArrow}>→</Text>
            </Pressable>

            <Pressable style={styles.secondaryButton} onPress={() => router.replace('/')}>
              <Text style={styles.secondaryButtonText}>Continue exploring hotels</Text>
            </Pressable>
          </View>
        </ScrollView>
        <BottomTabBar />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.page, isWide && styles.pageWide]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.backText}>Back to hotel</Text>
          </Pressable>

          <View style={styles.pageHeading}>
            <Text style={styles.eyebrow}>YOUR NEXT STAY</Text>
            <Text style={styles.heading}>Complete your booking</Text>
            <Text style={styles.subtitle}>
              A few details and your reservation will be on its way.
            </Text>
          </View>

          <View style={styles.hotelCard}>
            <View style={styles.hotelIcon}>
              <Text style={styles.hotelIconText}>⌂</Text>
            </View>

            <View style={styles.hotelCardContent}>
              <Text style={styles.hotelCardLabel}>YOU ARE BOOKING AT</Text>
              <Text style={styles.hotelName}>{hotelName}</Text>
              <Text style={styles.roomName}>{roomName}</Text>
            </View>

            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>SELECTED</Text>
            </View>
          </View>

          <View style={[styles.bookingColumns, isWide && styles.bookingColumnsWide]}>
            <View style={styles.mainColumn}>
              <View style={styles.card}>
                <SectionHeading
                  number="01"
                  title="Your stay"
                  subtitle="Choose your arrival and departure dates."
                />

                <View style={[styles.dateFields, isWide && styles.dateFieldsWide]}>
                  <View style={styles.dateField}>
                    <Text style={styles.fieldLabel}>CHECK-IN DATE</Text>
                    <TextInput
                      style={styles.input}
                      value={checkIn}
                      onChangeText={setCheckIn}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={COLORS.muted}
                      autoCapitalize="none"
                    />
                    <Text style={styles.fieldHint}>Format: YYYY-MM-DD</Text>
                  </View>

                  <View style={styles.dateField}>
                    <Text style={styles.fieldLabel}>CHECK-OUT DATE</Text>
                    <TextInput
                      style={styles.input}
                      value={checkOut}
                      onChangeText={setCheckOut}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={COLORS.muted}
                      autoCapitalize="none"
                    />
                    <Text style={styles.fieldHint}>Format: YYYY-MM-DD</Text>
                  </View>
                </View>

                <View style={styles.nightsBanner}>
                  <Text style={styles.nightsIcon}>◷</Text>
                  <Text style={styles.nightsText}>
                    {nights > 0
                      ? `${nights} ${nights === 1 ? 'night' : 'nights'} selected`
                      : 'Enter valid dates to calculate your stay'}
                  </Text>
                </View>
              </View>

              <View style={styles.card}>
                <SectionHeading
                  number="02"
                  title="Guests and rooms"
                  subtitle={`Maximum ${maxGuests} guests per room.`}
                />

                <CounterRow
                  label="Rooms"
                  description="Number of rooms you need"
                  value={rooms}
                  onDecrease={() => updateCounter(rooms, setRooms, -1, 1, 20)}
                  onIncrease={() => updateCounter(rooms, setRooms, 1, 1, 20)}
                />

                <View style={styles.counterDivider} />

                <CounterRow
                  label="Adults"
                  description="Guests aged 18 or above"
                  value={adults}
                  onDecrease={() => updateCounter(adults, setAdults, -1, 1, 50)}
                  onIncrease={() => updateCounter(adults, setAdults, 1, 1, 50)}
                />

                <View style={styles.counterDivider} />

                <CounterRow
                  label="Children"
                  description="Guests under 18"
                  value={children}
                  onDecrease={() => updateCounter(children, setChildren, -1, 0, 50)}
                  onIncrease={() => updateCounter(children, setChildren, 1, 0, 50)}
                />

                <View style={styles.capacityNotice}>
                  <Text style={styles.capacityIcon}>i</Text>
                  <Text style={styles.capacityText}>
                    {adultCount + childCount} of {maxGuests * roomCount} guest spaces selected
                    across your rooms.
                  </Text>
                </View>
              </View>

              <View style={styles.card}>
                <SectionHeading
                  number="03"
                  title="Special requests"
                  subtitle="Optional information for the hotel."
                />

                <TextInput
                  style={[styles.input, styles.multiline]}
                  value={specialRequests}
                  onChangeText={setSpecialRequests}
                  placeholder="Tell the hotel about any additional requests..."
                  placeholderTextColor={COLORS.muted}
                  multiline
                  maxLength={1000}
                  textAlignVertical="top"
                />

                <Text style={styles.characterCount}>{specialRequests.length}/1000 characters</Text>
              </View>
            </View>

            <View style={[styles.summaryColumn, isWide && styles.summaryColumnWide]}>
              <View style={styles.priceCard}>
                <Text style={styles.priceEyebrow}>BOOKING SUMMARY</Text>
                <Text style={styles.priceCardTitle}>Your estimated price</Text>

                <Text style={styles.totalPrice}>{formatPrice(estimatedTotal, currency)}</Text>
                <Text style={styles.totalCaption}>Estimated total for your stay</Text>

                <View style={styles.priceDivider} />

                <SummaryRow label="Price per night" value={formatPrice(priceMinor, currency)} />
                <SummaryRow label="Number of nights" value={String(nights > 0 ? nights : 0)} />
                <SummaryRow label="Number of rooms" value={String(roomCount || 0)} />

                <View style={styles.priceDivider} />

                <SummaryRow
                  label="Estimated total"
                  value={formatPrice(estimatedTotal, currency)}
                  strong
                />

                <Text style={styles.priceDisclaimer}>
                  Final availability and price are verified by the hotel booking server when you
                  submit.
                </Text>
              </View>

              <View style={styles.secureNotice}>
                <Text style={styles.secureIcon}>✓</Text>
                <View style={styles.secureContent}>
                  <Text style={styles.secureTitle}>Secure reservation</Text>
                  <Text style={styles.secureText}>
                    Your booking is submitted through our secure platform.
                  </Text>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  (submitting || pressed) && styles.buttonPressed,
                  submitting && styles.disabledButton,
                ]}
                onPress={handleBooking}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>Confirm reservation</Text>
                    <Text style={styles.buttonArrow}>→</Text>
                  </>
                )}
              </Pressable>

              <Text style={styles.footerNote}>
                You must be signed in. Your reservation will be created with pending status.
              </Text>
            </View>
          </View>

          <Text style={styles.footerBrand}>HOTEL BOOKING PLATFORM</Text>
        </View>
      </ScrollView>
      <BottomTabBar />
    </SafeAreaView>
  );
}

function SectionHeading({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionNumber}>
        <Text style={styles.sectionNumberText}>{number}</Text>
      </View>
      <View style={styles.sectionHeadingContent}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function CounterRow({
  label,
  description,
  value,
  onDecrease,
  onIncrease,
}: {
  label: string;
  description: string;
  value: string;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={styles.counterRow}>
      <View style={styles.counterInfo}>
        <Text style={styles.counterLabel}>{label}</Text>
        <Text style={styles.counterDescription}>{description}</Text>
      </View>

      <View style={styles.counterControls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          style={styles.counterButton}
          onPress={onDecrease}
        >
          <Text style={styles.counterButtonText}>−</Text>
        </Pressable>

        <Text style={styles.counterValue}>{value}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          style={styles.counterButton}
          onPress={onIncrease}
        >
          <Text style={styles.counterButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, strong && styles.summaryStrong]}>{label}</Text>
      <Text style={[styles.summaryValue, strong && styles.summaryStrong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  page: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 20,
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
  pageHeading: {
    marginBottom: 22,
  },
  eyebrow: {
    color: '#A38A5D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 8,
  },
  heading: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },
  hotelCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  hotelIcon: {
    width: 49,
    height: 49,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  hotelIconText: {
    color: COLORS.white,
    fontSize: 28,
  },
  hotelCardContent: {
    flex: 1,
  },
  hotelCardLabel: {
    color: '#C6D9CE',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  hotelName: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 4,
  },
  roomName: {
    color: '#D8E7DE',
    fontSize: 11,
    marginTop: 4,
  },
  selectedBadge: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
  },
  selectedBadgeText: {
    color: COLORS.white,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  bookingColumns: {
    flexDirection: 'column',
    gap: 15,
  },
  bookingColumnsWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  summaryColumn: {
    width: '100%',
  },
  summaryColumnWide: {
    flex: 0.8,
    width: undefined,
  },
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    marginBottom: 15,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionNumber: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sectionNumberText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  sectionHeadingContent: {
    flex: 1,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },
  dateFields: {
    gap: 14,
  },
  dateFieldsWide: {
    flexDirection: 'row',
  },
  dateField: {
    flex: 1,
    minWidth: 0,
  },
  fieldLabel: {
    color: COLORS.text,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 13,
    color: COLORS.text,
    fontSize: 13,
    backgroundColor: '#FBFCFB',
  },
  fieldHint: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 6,
  },
  nightsBanner: {
    backgroundColor: COLORS.light,
    borderRadius: 11,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 17,
  },
  nightsIcon: {
    color: COLORS.primary,
    fontSize: 18,
    marginRight: 9,
  },
  nightsText: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: '800',
    flex: 1,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 13,
  },
  counterInfo: {
    flex: 1,
  },
  counterLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  counterDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  counterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  counterButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#FBFCFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterButtonText: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '700',
  },
  counterValue: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
    minWidth: 18,
    textAlign: 'center',
  },
  counterDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  capacityNotice: {
    backgroundColor: COLORS.goldLight,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
  },
  capacityIcon: {
    color: '#92713D',
    fontWeight: '900',
    marginRight: 9,
  },
  capacityText: {
    color: '#806B48',
    fontSize: 10,
    lineHeight: 16,
    flex: 1,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  characterCount: {
    color: COLORS.muted,
    fontSize: 9,
    textAlign: 'right',
    marginTop: 8,
  },
  priceCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 19,
  },
  priceEyebrow: {
    color: '#A38A5D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.7,
  },
  priceCardTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 10,
  },
  totalPrice: {
    color: COLORS.primary,
    fontSize: 27,
    fontWeight: '900',
    marginTop: 13,
  },
  totalCaption: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  priceDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 9,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 11,
    flex: 1,
  },
  summaryValue: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'right',
  },
  summaryStrong: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  priceDisclaimer: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 17,
    marginTop: 13,
  },
  secureNotice: {
    backgroundColor: COLORS.light,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 14,
    marginBottom: 12,
  },
  secureIcon: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '900',
    marginRight: 11,
  },
  secureContent: {
    flex: 1,
  },
  secureTitle: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: '900',
  },
  secureText: {
    color: '#64796D',
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    paddingHorizontal: 17,
    paddingVertical: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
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
    marginTop: 12,
  },
  footerBrand: {
    color: '#A0AAA3',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 28,
  },
  confirmationScroll: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 45,
    justifyContent: 'center',
  },
  confirmation: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  confirmationWide: {
    maxWidth: 620,
  },
  successIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  successIcon: {
    color: COLORS.white,
    fontSize: 37,
    fontWeight: '900',
  },
  successEyebrow: {
    color: '#A38A5D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
  },
  successTitle: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 8,
  },
  successSubtitle: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 22,
  },
  confirmationCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 19,
  },
  label: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  reference: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 8,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 13,
  },
  confirmationNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.goldLight,
    borderRadius: 13,
    padding: 14,
    marginTop: 15,
    marginBottom: 14,
  },
  noticeIcon: {
    color: '#92713D',
    fontSize: 15,
    fontWeight: '900',
    marginRight: 10,
  },
  confirmationNote: {
    color: '#806B48',
    fontSize: 11,
    lineHeight: 18,
    flex: 1,
  },
  secondaryButton: {
    padding: 15,
    alignItems: 'center',
    marginTop: 7,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
});
