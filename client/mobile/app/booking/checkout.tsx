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
        <Text style={styles.eyebrow}>GRACE HOTEL</Text>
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
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 45,
  },
  centered: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },
  eyebrow: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    color: '#0F172A',
    fontSize: 27,
    fontWeight: '900',
    marginTop: 9,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 9,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailLabel: {
    color: '#64748B',
    fontSize: 13,
    flex: 1,
  },
  detailValue: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
    flex: 1.5,
    textAlign: 'right',
  },
  inputDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 12,
  },
  textArea: {
    minHeight: 115,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    padding: 13,
    color: '#0F172A',
    fontSize: 14,
  },
  characterCount: {
    color: '#94A3B8',
    fontSize: 11,
    textAlign: 'right',
    marginTop: 7,
  },
  noticeCard: {
    backgroundColor: '#F0FDFA',
    borderRadius: 14,
    padding: 17,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  noticeTitle: {
    color: '#115E59',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 9,
  },
  noticeText: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 13,
    marginTop: 17,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 20,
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
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 12,
  },
  primaryButton: {
    backgroundColor: '#0F766E',
    minHeight: 53,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginTop: 22,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  secondaryButton: {
    minHeight: 47,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  footerNote: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 14,
  },
  disabledButton: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.8,
  },
});
