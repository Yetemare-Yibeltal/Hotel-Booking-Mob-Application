import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useHotelAvailability } from './availability.hooks';
import type { AvailableRoomType, AvailabilitySearchInput } from './availability.api';

interface Props {
  hotelSlug: string;
  onSelectRoom?: (roomTypeId: string, search: AvailabilitySearchInput) => void;
}

function getDateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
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

function RoomAvailabilityCard({
  room,
  numberOfRooms,
  onSelect,
}: {
  room: AvailableRoomType;
  numberOfRooms: number;
  onSelect?: () => void;
}) {
  return (
    <View style={styles.resultCard}>
      <View style={styles.resultHeader}>
        <Text style={styles.roomName}>{room.name}</Text>
        <View
          style={[
            styles.statusBadge,
            room.isAvailable ? styles.availableBadge : styles.unavailableBadge,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              room.isAvailable ? styles.availableText : styles.unavailableText,
            ]}
          >
            {room.isAvailable ? 'Available' : 'Unavailable'}
          </Text>
        </View>
      </View>

      {room.description ? <Text style={styles.description}>{room.description}</Text> : null}

      <Text style={styles.capacity}>
        Up to {room.maxAdults} adults · {room.maxChildren} children
      </Text>

      <Text style={styles.inventory}>
        {room.availableRooms} of {room.totalRooms} rooms available
      </Text>

      <Text style={styles.price}>
        {room.totalPriceMinor !== null
          ? formatPrice(room.totalPriceMinor, room.currency)
          : 'Price unavailable'}
      </Text>

      <Text style={styles.priceNote}>
        Total for {numberOfRooms} rooms × {room.numberOfNights} nights
      </Text>

      {room.averageNightlyRateMinor !== null ? (
        <Text style={styles.averagePrice}>
          Average {formatPrice(room.averageNightlyRateMinor, room.currency)} per room / night
        </Text>
      ) : null}

      {room.nightlyPrices.some((night) => night.isSeasonal) ? (
        <Text style={styles.seasonalNote}>
          Seasonal rates are included in this estimate.
        </Text>
      ) : null}

      {room.isAvailable && onSelect ? (
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.selectButton, pressed && styles.pressed]}
          onPress={onSelect}
        >
          <Text style={styles.selectButtonText}>Select this room</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function AvailabilitySearch({ hotelSlug, onSelectRoom }: Props) {
  const { availability, loading, error, search, clear } = useHotelAvailability(hotelSlug);

  const [checkInDate, setCheckInDate] = useState(() => getDateOffset(1));
  const [checkOutDate, setCheckOutDate] = useState(() => getDateOffset(2));
  const [adultCount, setAdultCount] = useState('2');
  const [childCount, setChildCount] = useState('0');
  const [numberOfRooms, setNumberOfRooms] = useState('1');
  const [validationError, setValidationError] = useState<string | null>(null);

  async function handleSearch() {
    setValidationError(null);

    const adults = Number(adultCount);
    const children = Number(childCount);
    const rooms = Number(numberOfRooms);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkInDate) || !/^\d{4}-\d{2}-\d{2}$/.test(checkOutDate)) {
      setValidationError('Enter dates in YYYY-MM-DD format.');
      return;
    }

    if (checkOutDate <= checkInDate) {
      setValidationError('Check-out must be after check-in.');
      return;
    }

    if (!Number.isInteger(adults) || adults < 1 || adults > 50) {
      setValidationError('Enter between 1 and 50 adults.');
      return;
    }

    if (!Number.isInteger(children) || children < 0 || children > 50) {
      setValidationError('Enter between 0 and 50 children.');
      return;
    }

    if (!Number.isInteger(rooms) || rooms < 1 || rooms > 20) {
      setValidationError('Enter between 1 and 20 rooms.');
      return;
    }

    await search({
      checkInDate,
      checkOutDate,
      adultCount: adults,
      childCount: children,
      numberOfRooms: rooms,
    });
  }

  function updateCount(value: string, setter: (value: string) => void) {
    if (/^\d*$/.test(value)) {
      setter(value);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Check room availability</Text>
      <Text style={styles.subtitle}>
        Choose your dates and guests to see live room availability and prices.
      </Text>

      <View style={styles.field}>
        <Text style={styles.label}>CHECK-IN DATE</Text>
        <TextInput
          value={checkInDate}
          onChangeText={setCheckInDate}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          style={styles.input}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>CHECK-OUT DATE</Text>
        <TextInput
          value={checkOutDate}
          onChangeText={setCheckOutDate}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          style={styles.input}
        />
      </View>

      <View style={styles.countRow}>
        <View style={styles.countField}>
          <Text style={styles.label}>ADULTS</Text>
          <TextInput
            value={adultCount}
            onChangeText={(value) => updateCount(value, setAdultCount)}
            keyboardType="number-pad"
            style={styles.input}
          />
        </View>

        <View style={styles.countField}>
          <Text style={styles.label}>CHILDREN</Text>
          <TextInput
            value={childCount}
            onChangeText={(value) => updateCount(value, setChildCount)}
            keyboardType="number-pad"
            style={styles.input}
          />
        </View>

        <View style={styles.countField}>
          <Text style={styles.label}>ROOMS</Text>
          <TextInput
            value={numberOfRooms}
            onChangeText={(value) => updateCount(value, setNumberOfRooms)}
            keyboardType="number-pad"
            style={styles.input}
          />
        </View>
      </View>

      {validationError ? <Text style={styles.error}>{validationError}</Text> : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        disabled={loading}
        onPress={() => void handleSearch()}
        style={({ pressed }) => [
          styles.searchButton,
          pressed && styles.pressed,
          loading && styles.disabledButton,
        ]}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.searchButtonText}>Search availability</Text>
        )}
      </Pressable>

      {availability ? (
        <View style={styles.results}>
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>Search results</Text>
            <Text style={styles.resultsCount}>{availability.availableRoomTypes} available</Text>
          </View>

          <Text style={styles.searchSummary}>
            {availability.search.numberOfNights} nights · {availability.search.adultCount} adults ·{' '}
            {availability.search.childCount} children · {availability.search.numberOfRooms} rooms
          </Text>

          {availability.roomTypes.length === 0 ? (
            <Text style={styles.emptyText}>This hotel has no published room types yet.</Text>
          ) : (
            availability.roomTypes.map((room) => (
              <RoomAvailabilityCard
                key={room.id}
                room={room}
                numberOfRooms={availability.search.numberOfRooms}
                onSelect={
                  room.isAvailable && onSelectRoom ? () => onSelectRoom(room.id, availability.search) : undefined
                }
              />
            ))
          )}

          <Pressable accessibilityRole="button" onPress={clear} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Clear search results</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 17,
    marginTop: 25,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 18,
  },
  field: {
    marginBottom: 13,
  },
  label: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#64748B',
    marginBottom: 7,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    fontSize: 14,
  },
  countRow: {
    flexDirection: 'row',
    gap: 9,
  },
  countField: {
    flex: 1,
  },
  error: {
    color: '#B91C1C',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  searchButton: {
    minHeight: 48,
    borderRadius: 11,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 17,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.75,
  },
  results: {
    marginTop: 24,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsTitle: {
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '800',
  },
  resultsCount: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '700',
  },
  searchSummary: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 8,
    marginBottom: 13,
  },
  resultCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
    padding: 14,
    marginBottom: 12,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roomName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  availableBadge: {
    backgroundColor: '#CCFBF1',
  },
  unavailableBadge: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  availableText: {
    color: '#115E59',
  },
  unavailableText: {
    color: '#991B1B',
  },
  description: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  capacity: {
    color: '#475569',
    fontSize: 12,
    marginTop: 9,
  },
  inventory: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 5,
  },
  price: {
    color: '#0F766E',
    fontSize: 19,
    fontWeight: '800',
    marginTop: 12,
  },
  priceNote: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 3,
  },
  selectButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#0F766E',
    borderRadius: 9,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 12,
  },
  selectButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    paddingVertical: 12,
  },
  clearButton: {
    alignSelf: 'center',
    padding: 10,
    marginTop: 4,
  },
  clearButtonText: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '700',
  },

  averagePrice: {
    color: '#475569',
    fontSize: 12,
    marginTop: 5,
  },
  seasonalNote: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
});
