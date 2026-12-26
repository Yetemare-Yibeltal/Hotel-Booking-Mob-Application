import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useBookings } from '../../src/features/bookings/bookings.hooks';

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function formatDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return parsed.toLocaleDateString('en', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function getNightCount(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00.000Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00.000Z`).getTime();

  return Math.round((end - start) / 86400000);
}

export default function CheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const hotelSlug = getParam(params.hotelSlug);
  const roomTypeId = getParam(params.roomTypeId);
  const checkInDate = getParam(params.checkInDate);
  const checkOutDate = getParam(params.checkOutDate);
  const adultCount = getParam(params.adultCount);
  const childCount = getParam(params.childCount);
  const numberOfRooms = getParam(params.numberOfRooms);

  const [specialRequests, setSpecialRequests] = useState('');
  const { addBooking, loading, error, clearError } = useBookings();

  const criteria = useMemo(() => {
    const adults = Number(adultCount);
    const children = Number(childCount);
    const rooms = Number(numberOfRooms);

    return {
      adultCount: adults,
      childCount: children,
      numberOfRooms: rooms,
    };
  }, [adultCount, childCount, numberOfRooms]);

  const nights = getNightCount(checkInDate, checkOutDate);

  const validParams =
    Boolean(hotelSlug.trim()) &&
    Boolean(roomTypeId.trim()) &&
    /^\d{4}-\d{2}-\d{2}$/.test(checkInDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(checkOutDate) &&
    nights > 0 &&
    Number.isInteger(criteria.adultCount) &&
    criteria.adultCount >= 1 &&
    criteria.adultCount <= 50 &&
    Number.isInteger(criteria.childCount) &&
    criteria.childCount >= 0 &&
    criteria.childCount <= 50 &&
    Number.isInteger(criteria.numberOfRooms) &&
    criteria.numberOfRooms >= 1 &&
    criteria.numberOfRooms <= 20;

  async function handleCreateBooking() {
    if (!validParams || loading) {
      return;
    }

    clearError();

    try {
      const booking = await addBooking(hotelSlug, {
        roomTypeId,
        checkInDate,
        checkOutDate,
        numberOfRooms: criteria.numberOfRooms,
        adultCount: criteria.adultCount,
        childCount: criteria.childCount,
        ...(specialRequests.trim() ? { specialRequests: specialRequests.trim() } : {}),
      });

      router.replace({
        pathname: '/booking/confirmation' as never,
        params: {
          bookingReference: booking.bookingReference,
        },
      } as never);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'We could not create your booking. Please try again.';

      Alert.alert('Booking unsuccessful', message);
    }
  }

  if (!validParams) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Invalid booking information</Text>
        <Text style={styles.message}>
          Some booking details are missing or invalid. Please return to the hotel and select your
          room again.
        </Text>

        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Back to room selection</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>HOTEL BOOKING</Text>
        <Text style={styles.title}>Complete your booking</Text>
        <Text style={styles.subtitle}>
          Review your stay details before confirming your reservation.
        </Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Your reservation</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Hotel</Text>
            <Text style={styles.detailValue}>{hotelSlug}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Check-in</Text>
            <Text style={styles.detailValue}>{formatDate(checkInDate)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Check-out</Text>
            <Text style={styles.detailValue}>{formatDate(checkOutDate)}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration</Text>
            <Text style={styles.detailValue}>
              {nights} {nights === 1 ? 'night' : 'nights'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Adults</Text>
            <Text style={styles.detailValue}>{criteria.adultCount}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Children</Text>
            <Text style={styles.detailValue}>{criteria.childCount}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Rooms</Text>
            <Text style={styles.detailValue}>{criteria.numberOfRooms}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Special requests</Text>
          <Text style={styles.inputDescription}>
            Let the hotel know about any preferences or additional requirements. These requests are
            subject to hotel approval.
          </Text>

          <TextInput
            style={styles.textArea}
            value={specialRequests}
            onChangeText={(value) => {
              setSpecialRequests(value.slice(0, 1000));
              if (error) clearError();
            }}
            placeholder="Example: Late arrival, extra pillows..."
            placeholderTextColor="#94A3B8"
            multiline
            textAlignVertical="top"
            maxLength={1000}
            editable={!loading}
            accessibilityLabel="Special booking requests"
          />

          <Text style={styles.characterCount}>{specialRequests.length}/1000 characters</Text>
        </View>

        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Booking and pricing information</Text>
          <Text style={styles.noticeText}>
            Your reservation will be created with PENDING status. The server will verify room
            availability and calculate the final booking amount using the hotel's current room
            price.
          </Text>
          <Text style={styles.noticeText}>
            Creating this reservation does not mean that payment has been completed.
          </Text>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: loading, busy: loading }}
          disabled={loading}
          onPress={handleCreateBooking}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && !loading && styles.pressed,
            loading && styles.disabledButton,
          ]}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Creating reservation...</Text>
            </View>
          ) : (
            <Text style={styles.primaryButtonText}>Confirm reservation</Text>
          )}
        </Pressable>

        <Pressable disabled={loading} style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Return to room selection</Text>
        </Pressable>

        <Text style={styles.footerNote}>
          Your booking details are securely submitted to the hotel booking server.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 48,
  },
  centered: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 26,
  },
  eyebrow: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2.1,
  },
  title: {
    color: '#0F172A',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 10,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.035,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 15,
    letterSpacing: -0.2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailLabel: {
    color: '#64748B',
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  detailValue: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '800',
    flex: 1.5,
    textAlign: 'right',
    lineHeight: 19,
  },
  inputDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 20,
    marginBottom: 14,
  },
  textArea: {
    minHeight: 125,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    padding: 15,
    color: '#0F172A',
    fontSize: 14,
    lineHeight: 21,
  },
  characterCount: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 9,
  },
  noticeCard: {
    backgroundColor: '#F0FDFA',
    borderRadius: 17,
    padding: 19,
    marginTop: 19,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  noticeTitle: {
    color: '#115E59',
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 10,
  },
  noticeText: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 21,
    marginTop: 6,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 15,
    marginTop: 18,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 21,
  },
  errorTitle: {
    color: '#991B1B',
    fontSize: 21,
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
  primaryButton: {
    backgroundColor: '#0F766E',
    minHeight: 56,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 23,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 9,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  secondaryButton: {
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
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
  footerNote: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 12,
  },
  disabledButton: {
    opacity: 0.58,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
