import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRoomAvailability } from '../../src/features/rooms/rooms.hooks';

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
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

export default function RoomSelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const roomTypeId = getParam(params.roomTypeId);
  const hotelSlug = getParam(params.hotelSlug);
  const checkInDate = getParam(params.checkInDate);
  const checkOutDate = getParam(params.checkOutDate);
  const adultCount = getParam(params.adultCount);
  const childCount = getParam(params.childCount);
  const numberOfRooms = getParam(params.numberOfRooms);

  const { selectedRoom, loading, error, selectRoom } = useRoomAvailability(hotelSlug);
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [failedImageIds, setFailedImageIds] = useState<Set<string>>(() => new Set());

  const markImageFailed = useCallback((imageId: string) => {
    setFailedImageIds((previous) => {
      const next = new Set(previous);
      next.add(imageId);
      return next;
    });
  }, []);

  const criteria = useMemo(
    () => ({
      checkInDate,
      checkOutDate,
      adultCount: Number(adultCount),
      childCount: Number(childCount),
      numberOfRooms: Number(numberOfRooms),
    }),
    [checkInDate, checkOutDate, adultCount, childCount, numberOfRooms],
  );

  const validParams =
    Boolean(roomTypeId) &&
    Boolean(hotelSlug) &&
    /^\d{4}-\d{2}-\d{2}$/.test(checkInDate) &&
    /^\d{4}-\d{2}-\d{2}$/.test(checkOutDate) &&
    checkOutDate > checkInDate &&
    Number.isInteger(criteria.adultCount) &&
    criteria.adultCount >= 1 &&
    criteria.adultCount <= 50 &&
    Number.isInteger(criteria.childCount) &&
    criteria.childCount >= 0 &&
    criteria.childCount <= 50 &&
    Number.isInteger(criteria.numberOfRooms) &&
    criteria.numberOfRooms >= 1 &&
    criteria.numberOfRooms <= 20;

  const loadRoom = useCallback(() => {
    if (validParams) {
      void selectRoom(roomTypeId, criteria);
    }
  }, [validParams, selectRoom, roomTypeId, criteria]);

  useEffect(() => {
    loadRoom();
  }, [loadRoom]);

  function continueToCheckout() {
    if (!selectedRoom) {
      return;
    }

    router.push({
      pathname: '/booking/checkout' as never,
      params: {
        hotelSlug,
        roomTypeId,
        checkInDate,
        checkOutDate,
        adultCount,
        childCount: String(criteria.childCount),
        numberOfRooms,
      },
    });
  }

  if (!validParams) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Invalid room selection</Text>
        <Text style={styles.message}>
          The room information or search details are missing. Return to the hotel page and search
          for available rooms again.
        </Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Back to hotel</Text>
        </Pressable>
      </View>
    );
  }

  if (loading && !selectedRoom) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0F766E" />
        <Text style={styles.message}>Checking room availability...</Text>
      </View>
    );
  }

  if (error || !selectedRoom) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Unable to load this room</Text>
        <Text style={styles.message}>{error ?? 'Room information could not be retrieved.'}</Text>

        <Pressable style={styles.primaryButton} onPress={loadRoom} disabled={loading}>
          <Text style={styles.primaryButtonText}>{loading ? 'Checking...' : 'Try again'}</Text>
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const room = selectedRoom.roomType;
  const search = selectedRoom.search;
  const roomImages = room.images ?? [];
  const primaryImage = roomImages.find((image) => image.isPrimary) ?? roomImages[0] ?? null;
  const activeImage =
    roomImages.find((image) => image.id === activeImageId) ?? primaryImage;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>ROOM SELECTION</Text>
      <Text style={styles.title}>{room.name}</Text>

      <View style={styles.gallery}>
        {activeImage && !failedImageIds.has(activeImage.id) ? (
          <Image
            source={{ uri: activeImage.imageUrl }}
            style={styles.heroImage}
            resizeMode="cover"
            accessibilityLabel={activeImage.altText ?? `${room.name} room photo`}
            onError={() => markImageFailed(activeImage.id)}
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderIcon}>▧</Text>
            <Text style={styles.placeholderText}>Room photos coming soon</Text>
          </View>
        )}

        {roomImages.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbnailList}
          >
            {roomImages.map((image) => (
              <Pressable
                key={image.id}
                accessibilityRole="button"
                accessibilityLabel={image.altText ?? `View ${room.name} photo`}
                accessibilityState={{ selected: activeImage?.id === image.id }}
                onPress={() => setActiveImageId(image.id)}
                style={[
                  styles.thumbnailButton,
                  activeImage?.id === image.id && styles.activeThumbnail,
                ]}
              >
                {failedImageIds.has(image.id) ? (
                  <View style={[styles.thumbnailImage, styles.thumbnailFallback]}>
                    <Text style={styles.thumbnailFallbackText}>▧</Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: image.imageUrl }}
                    style={styles.thumbnailImage}
                    resizeMode="cover"
                    onError={() => markImageFailed(image.id)}
                  />
                )}
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {roomImages.length > 0 ? (
          <Text style={styles.photoCount}>
            {roomImages.length} {roomImages.length === 1 ? 'photo' : 'photos'}
          </Text>
        ) : null}
      </View>

      {room.description ? <Text style={styles.description}>{room.description}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Room information</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Maximum adults</Text>
          <Text style={styles.detailValue}>{room.maxAdults}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Maximum children</Text>
          <Text style={styles.detailValue}>{room.maxChildren}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Room size</Text>
          <Text style={styles.detailValue}>
            {room.sizeSqm !== null ? `${room.sizeSqm} m²` : 'Not specified'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Available rooms</Text>
          <Text style={styles.detailValue}>{room.availableRooms}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Your stay</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Check-in</Text>
          <Text style={styles.detailValue}>{search.checkInDate}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Check-out</Text>
          <Text style={styles.detailValue}>{search.checkOutDate}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Duration</Text>
          <Text style={styles.detailValue}>{Math.round((new Date(search.checkOutDate).getTime() - new Date(search.checkInDate).getTime()) / 86400000)} nights</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Adults</Text>
          <Text style={styles.detailValue}>{search.adultCount}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Children</Text>
          <Text style={styles.detailValue}>{search.childCount}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Rooms requested</Text>
          <Text style={styles.detailValue}>{search.numberOfRooms}</Text>
        </View>
      </View>

      <View style={styles.priceCard}>
        <Text style={styles.sectionTitle}>Price summary</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Base price per night (per room)</Text>
          <Text style={styles.detailValue}>{formatPrice(room.basePriceMinor, room.currency)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Average nightly rate (per room)</Text>
          <Text style={styles.detailValue}>
            {room.averageNightlyRateMinor !== null
              ? formatPrice(room.averageNightlyRateMinor, room.currency)
              : 'Unavailable'}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Rooms × nights</Text>
          <Text style={styles.detailValue}>
            {search.numberOfRooms} × {search.numberOfNights}
          </Text>
        </View>

        {room.nightlyPrices.length > 0 ? (
          <View style={styles.nightlyBreakdown}>
            <Text style={styles.breakdownTitle}>Nightly price breakdown (per room)</Text>
            {room.nightlyPrices.map((night) => (
              <View key={night.date} style={styles.detailRow}>
                <View style={styles.nightDescription}>
                  <Text style={styles.detailLabel}>{night.date}</Text>
                  {night.isSeasonal && night.seasonalRateName ? (
                    <Text style={styles.seasonalLabel}>{night.seasonalRateName}</Text>
                  ) : null}
                </View>
                <Text style={styles.detailValue}>
                  {formatPrice(night.pricePerNightMinor, room.currency)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <Text style={styles.totalLabel}>Estimated total for all rooms</Text>
        <Text style={styles.totalPrice}>
          {room.totalPriceMinor !== null
            ? formatPrice(room.totalPriceMinor, room.currency)
            : 'Price unavailable'}
        </Text>

        <Text style={styles.priceNote}>
          Nightly rates are shown per room. The total includes all requested rooms and is calculated by the booking server.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={!room.isAvailable || room.totalPriceMinor === null}
        onPress={continueToCheckout}
        style={({ pressed }) => [
          styles.primaryButton,
          pressed && styles.pressed,
          (!room.isAvailable || room.totalPriceMinor === null) && styles.disabledButton,
        ]}
      >
        <Text style={styles.primaryButtonText}>Continue to checkout</Text>
      </Pressable>

      <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryButtonText}>Back to hotel</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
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
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    color: '#0F172A',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 8,
  },
  gallery: {
    marginTop: 18,
  },
  heroImage: {
    width: '100%',
    height: 235,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: {
    color: '#64748B',
    fontSize: 42,
  },
  placeholderText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 8,
  },
  thumbnailList: {
    gap: 10,
    paddingTop: 12,
    paddingBottom: 4,
  },
  thumbnailButton: {
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  activeThumbnail: {
    borderColor: '#0F766E',
  },
  thumbnailFallback: {
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailFallbackText: {
    color: '#64748B',
    fontSize: 18,
  },
  thumbnailImage: {
    width: 76,
    height: 65,
    backgroundColor: '#E2E8F0',
  },
  photoCount: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 7,
  },
  description: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 17,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 12,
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
    textAlign: 'right',
  },
  priceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 18,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  nightlyBreakdown: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  breakdownTitle: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 5,
  },
  nightDescription: {
    flex: 1,
    gap: 3,
  },
  seasonalLabel: {
    color: '#0F766E',
    fontSize: 10,
    fontWeight: '700',
  },
  totalLabel: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 12,
  },
  totalPrice: {
    color: '#0F766E',
    fontSize: 27,
    fontWeight: '900',
    marginTop: 5,
  },
  priceNote: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
  },
  primaryButton: {
    backgroundColor: '#0F766E',
    minHeight: 51,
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
  secondaryButton: {
    minHeight: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  errorTitle: {
    color: '#991B1B',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 12,
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
