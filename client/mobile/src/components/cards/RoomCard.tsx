import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RoomType } from '../../services/hotel-api';
import type { AvailableRoomType } from '../../features/availability/availability.api';

type RoomCardData = RoomType | AvailableRoomType;

interface Props {
  room: RoomCardData;
  onSelect?: () => void;
  actionLabel?: string;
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

function formatBedConfig(config: unknown): string | null {
  if (!config) return null;

  if (typeof config === 'string') return config;

  if (Array.isArray(config)) {
    return (
      config
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object') {
            const value = item as Record<string, unknown>;
            const count = value.count;
            const type = value.type ?? value.name;
            if (type) return `${count ? `${count} ` : ''}${String(type)}`;
          }
          return null;
        })
        .filter(Boolean)
        .join(' · ') || null
    );
  }

  if (typeof config === 'object') {
    const value = config as Record<string, unknown>;
    const parts = Object.entries(value)
      .filter(([, item]) => typeof item === 'string' || typeof item === 'number')
      .map(([key, item]) => `${String(item)} ${key}`);

    return parts.length ? parts.join(' · ') : null;
  }

  return null;
}

export default function RoomCard({ room, onSelect, actionLabel = 'Select this room' }: Props) {
  const isAvailabilityRoom = 'isAvailable' in room;
  const isAvailable = isAvailabilityRoom ? room.isAvailable : true;

  const imageUrl = isAvailabilityRoom
    ? (room.images?.find((image) => image.isPrimary)?.imageUrl ?? room.images?.[0]?.imageUrl)
    : undefined;

  const bedDescription = formatBedConfig(room.bedConfig);
  const guestCapacity = 'maxGuests' in room ? room.maxGuests : room.maxAdults + room.maxChildren;

  const price = isAvailabilityRoom
    ? (room.averageNightlyRateMinor ?? room.basePriceMinor)
    : room.basePriceMinor;

  return (
    <View style={styles.card}>
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={`${room.name} room`}
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.placeholderIcon}>⌂</Text>
          <Text style={styles.placeholderText}>ROOM</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.headingRow}>
          <View style={styles.titleArea}>
            <Text style={styles.roomName}>{room.name}</Text>
            {room.sizeSqm ? <Text style={styles.roomSize}>{room.sizeSqm} m²</Text> : null}
          </View>

          {isAvailabilityRoom ? (
            <View
              style={[
                styles.statusBadge,
                isAvailable ? styles.availableBadge : styles.unavailableBadge,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  isAvailable ? styles.availableText : styles.unavailableText,
                ]}
              >
                {isAvailable ? 'Available' : 'Unavailable'}
              </Text>
            </View>
          ) : null}
        </View>

        {room.description ? (
          <Text style={styles.description} numberOfLines={3}>
            {room.description}
          </Text>
        ) : null}

        <View style={styles.features}>
          <View style={styles.feature}>
            <Text style={styles.featureIcon}>♙</Text>
            <Text style={styles.featureText}>Up to {guestCapacity} guests</Text>
          </View>

          {bedDescription ? (
            <View style={styles.feature}>
              <Text style={styles.featureIcon}>▤</Text>
              <Text style={styles.featureText} numberOfLines={1}>
                {bedDescription}
              </Text>
            </View>
          ) : null}
        </View>

        {isAvailabilityRoom ? (
          <Text style={styles.inventory}>
            {room.availableRooms} of {room.totalRooms} rooms available
          </Text>
        ) : null}

        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>
              {isAvailabilityRoom ? 'AVERAGE PER NIGHT' : 'STARTING FROM'}
            </Text>
            <Text style={styles.price}>{formatPrice(price, room.currency)}</Text>
            <Text style={styles.priceNote}>per room / night</Text>
          </View>

          {isAvailabilityRoom && room.totalPriceMinor !== null ? (
            <View style={styles.totalPrice}>
              <Text style={styles.totalLabel}>TOTAL ESTIMATE</Text>
              <Text style={styles.totalValue}>
                {formatPrice(room.totalPriceMinor, room.currency)}
              </Text>
              <Text style={styles.totalNote}>{room.numberOfNights} nights</Text>
            </View>
          ) : null}
        </View>

        {isAvailabilityRoom && room.nightlyPrices.some((night) => night.isSeasonal) ? (
          <Text style={styles.seasonalNote}>Seasonal pricing is included in this estimate.</Text>
        ) : null}

        {onSelect && isAvailable ? (
          <Pressable
            accessibilityRole="button"
            onPress={onSelect}
            style={({ pressed }) => [styles.selectButton, pressed && styles.pressed]}
          >
            <Text style={styles.selectButtonText}>{actionLabel}</Text>
            <Text style={styles.buttonArrow}>›</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E8EDE8',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: 175,
    backgroundColor: '#EAF0EB',
  },
  imagePlaceholder: {
    height: 145,
    backgroundColor: '#EAF0EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    color: '#47745D',
    fontSize: 48,
    fontWeight: '800',
  },
  placeholderText: {
    color: '#789080',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 3,
  },
  content: {
    padding: 16,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleArea: {
    flex: 1,
  },
  roomName: {
    color: '#173D2B',
    fontSize: 17,
    fontWeight: '900',
  },
  roomSize: {
    color: '#78877D',
    fontSize: 11,
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  availableBadge: {
    backgroundColor: '#E5F4EA',
  },
  unavailableBadge: {
    backgroundColor: '#FCE9E7',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  availableText: {
    color: '#247443',
  },
  unavailableText: {
    color: '#B33E35',
  },
  description: {
    color: '#68776D',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },
  features: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 15,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
  },
  featureIcon: {
    color: '#A47D3F',
    fontSize: 15,
  },
  featureText: {
    color: '#56665B',
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  inventory: {
    color: '#47745D',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 12,
  },
  priceRow: {
    borderTopWidth: 1,
    borderTopColor: '#EDF0EC',
    marginTop: 16,
    paddingTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  priceLabel: {
    color: '#8A948C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  price: {
    color: '#173D2B',
    fontSize: 21,
    fontWeight: '900',
    marginTop: 4,
  },
  priceNote: {
    color: '#8A948C',
    fontSize: 10,
    marginTop: 2,
  },
  totalPrice: {
    alignItems: 'flex-end',
  },
  totalLabel: {
    color: '#8A948C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  totalValue: {
    color: '#A47D3F',
    fontSize: 15,
    fontWeight: '900',
    marginTop: 5,
  },
  totalNote: {
    color: '#8A948C',
    fontSize: 10,
    marginTop: 2,
  },
  seasonalNote: {
    color: '#8A682F',
    backgroundColor: '#FBF4E7',
    borderRadius: 9,
    padding: 9,
    fontSize: 10,
    marginTop: 12,
  },
  selectButton: {
    minHeight: 46,
    backgroundColor: '#1D5038',
    borderRadius: 13,
    marginTop: 16,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  buttonArrow: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 26,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
});
