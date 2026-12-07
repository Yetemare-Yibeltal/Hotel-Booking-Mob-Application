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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { createBooking, type Booking } from '../services/booking-api';
import { getCurrentUser } from '../services/auth-api';

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  primary: '#174B3A',
  light: '#E8F2ED',
  text: '#17211D',
  muted: '#84918A',
  border: '#E8EDE9',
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
  return (Date.parse(`${checkOut}T00:00:00Z`) -
    Date.parse(`${checkIn}T00:00:00Z`)) / 86400000;
}

function formatPrice(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export default function BookingScreen() {
  const router = useRouter();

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
  const nights = validDate(checkIn) && validDate(checkOut)
    ? nightsBetween(checkIn, checkOut)
    : 0;

  const estimatedTotal =
    Number.isSafeInteger(priceMinor) && priceMinor >= 0 && nights > 0
      ? priceMinor * roomCount * nights
      : 0;

  const handleBooking = async () => {
    if (!slug || !roomTypeId) {
      Alert.alert('Booking unavailable', 'The hotel or room information is incomplete.');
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
      !Number.isInteger(roomCount) || roomCount < 1 || roomCount > 20 ||
      !Number.isInteger(adultCount) || adultCount < 1 || adultCount > 50 ||
      !Number.isInteger(childCount) || childCount < 0 || childCount > 50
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

      if (message.toLowerCase().includes('sign in') ||
          message.toLowerCase().includes('session has expired') ||
          message.toLowerCase().includes('unauthorized')) {
        Alert.alert(
          'Sign in required',
          'Please sign in to your customer account before booking.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign in', onPress: () => router.push('/account') },
          ],
        );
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
        <ScrollView contentContainerStyle={styles.confirmation}>
          <Text style={styles.successIcon}>✓</Text>
          <Text style={styles.successTitle}>Booking received!</Text>
          <Text style={styles.subtitle}>
            Your reservation has been created successfully.
          </Text>

          <View style={styles.card}>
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
            />
          </View>

          <Text style={styles.note}>
            Keep your booking reference. Your reservation status and payment instructions
            will be available through your account.
          </Text>

          <Pressable style={styles.primaryButton} onPress={() => router.replace('/account')}>
            <Text style={styles.primaryButtonText}>Go to my account</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={() => router.replace('/')}>
            <Text style={styles.secondaryButtonText}>Continue exploring hotels</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>‹ Back to hotel</Text>
        </Pressable>

        <Text style={styles.heading}>Complete your booking</Text>
        <Text style={styles.subtitle}>{hotelName}</Text>

        <View style={styles.card}>
          <Text style={styles.roomTitle}>{roomName}</Text>
          <Text style={styles.roomPrice}>
            {formatPrice(priceMinor, currency)} per night
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Your stay</Text>

          <Field
            label="Check-in date (YYYY-MM-DD)"
            value={checkIn}
            onChangeText={setCheckIn}
            placeholder="2026-12-08"
          />
          <Field
            label="Check-out date (YYYY-MM-DD)"
            value={checkOut}
            onChangeText={setCheckOut}
            placeholder="2026-12-09"
          />
          <Field
            label="Number of rooms"
            value={rooms}
            onChangeText={setRooms}
            keyboardType="number-pad"
          />
          <Field
            label="Adults"
            value={adults}
            onChangeText={setAdults}
            keyboardType="number-pad"
          />
          <Field
            label="Children"
            value={children}
            onChangeText={setChildren}
            keyboardType="number-pad"
          />
          <Text style={styles.fieldLabel}>Special requests (optional)</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={specialRequests}
            onChangeText={setSpecialRequests}
            placeholder="Any additional requests for the hotel?"
            placeholderTextColor={COLORS.muted}
            multiline
            maxLength={1000}
            textAlignVertical="top"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Price estimate</Text>
          <SummaryRow label="Price per night" value={formatPrice(priceMinor, currency)} />
          <SummaryRow label="Number of nights" value={String(nights > 0 ? nights : 0)} />
          <SummaryRow label="Rooms" value={String(roomCount || 0)} />
          <View style={styles.separator} />
          <SummaryRow
            label="Estimated total"
            value={formatPrice(estimatedTotal, currency)}
          />
          <Text style={styles.note}>
            Final availability and price are verified by the hotel booking server when you submit.
          </Text>
        </View>

        <Pressable
          style={[styles.primaryButton, submitting && styles.disabledButton]}
          onPress={handleBooking}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.primaryButtonText}>Confirm reservation</Text>
          )}
        </Pressable>
        <Text style={styles.footerNote}>
          You must be signed in. Your reservation will be created with pending status.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'number-pad';
}) {
  return (
    <>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        keyboardType={keyboardType || 'default'}
        autoCapitalize="none"
      />
    </>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 40 },
  confirmation: { padding: 22, paddingBottom: 45, flexGrow: 1, justifyContent: 'center' },
  backButton: { alignSelf: 'flex-start', paddingVertical: 12, marginBottom: 12 },
  backText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  heading: { color: COLORS.text, fontSize: 27, fontWeight: '800', marginTop: 8 },
  subtitle: { color: COLORS.muted, fontSize: 14, lineHeight: 21, marginTop: 7, marginBottom: 20 },
  card: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 17,
    marginBottom: 15,
  },
  roomTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  roomPrice: { color: COLORS.primary, fontWeight: '700', marginTop: 7 },
  sectionTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginBottom: 10 },
  fieldLabel: { color: COLORS.text, fontSize: 12, fontWeight: '700', marginTop: 13, marginBottom: 7 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: COLORS.text,
    fontSize: 14,
    backgroundColor: COLORS.white,
  },
  multiline: { minHeight: 90 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9 },
  summaryLabel: { color: COLORS.muted, fontSize: 13, flex: 1 },
  summaryValue: { color: COLORS.text, fontSize: 13, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  separator: { height: 1, backgroundColor: COLORS.border, marginVertical: 10 },
  note: { color: COLORS.muted, fontSize: 12, lineHeight: 19, marginTop: 12 },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 5,
  },
  primaryButtonText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  disabledButton: { opacity: 0.6 },
  secondaryButton: { padding: 15, alignItems: 'center', marginTop: 7 },
  secondaryButtonText: { color: COLORS.primary, fontWeight: '700' },
  footerNote: { color: COLORS.muted, fontSize: 11, textAlign: 'center', marginTop: 12, lineHeight: 17 },
  successIcon: {
    alignSelf: 'center',
    color: COLORS.white,
    backgroundColor: COLORS.primary,
    overflow: 'hidden',
    borderRadius: 40,
    width: 66,
    height: 66,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 36,
    fontWeight: '800',
    marginBottom: 18,
  },
  successTitle: { color: COLORS.primary, fontSize: 27, fontWeight: '800', textAlign: 'center' },
  reference: { color: COLORS.primary, fontSize: 20, fontWeight: '800', marginTop: 8 },
  label: { color: COLORS.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
});

