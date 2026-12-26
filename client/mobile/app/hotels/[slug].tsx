import { useCallback, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useHotelDetails } from '../../src/features/hotels/hotels.hooks';
import type { HotelRoomType } from '../../src/types/hotel.types';
import AvailabilitySearch from '../../src/features/availability/AvailabilitySearch';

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

function RoomCard({ room, onSelect }: { room: HotelRoomType; onSelect: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  const primaryImage = room.images?.find((image) => image.isPrimary) ?? room.images?.[0] ?? null;

  return (
    <View style={styles.roomCard}>
      {primaryImage && !imageFailed ? (
        <Image
          source={{ uri: primaryImage.imageUrl }}
          style={styles.roomImage}
          resizeMode="cover"
          accessibilityLabel={primaryImage.altText ?? `${room.name} room photo`}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={styles.roomIcon}>
          <Text style={styles.roomIconText}>▤</Text>
        </View>
      )}

      <View style={styles.roomContent}>
        <Text style={styles.roomName}>{room.name}</Text>

        {room.description ? <Text style={styles.roomDescription}>{room.description}</Text> : null}

        <View style={styles.roomFacts}>
          <Text style={styles.roomFact}>Up to {room.maxGuests} guests</Text>
          {room.sizeSqm ? <Text style={styles.roomFact}>{room.sizeSqm} m²</Text> : null}
        </View>

        <Text style={styles.roomPrice}>
          {formatPrice(room.basePriceMinor, room.currency)}
          <Text style={styles.perNight}> / night</Text>
        </Text>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.selectButton, pressed && styles.pressed]}
          onPress={onSelect}
        >
          <Text style={styles.selectButtonText}>View room</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function HotelDetailsScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const { hotel, loading, error, refresh } = useHotelDetails(slug ?? '');

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  if (loading && !hotel) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0F766E" />
        <Text style={styles.loadingText}>Loading hotel details...</Text>
      </View>
    );
  }

  if (error && !hotel) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Unable to load this hotel</Text>
        <Text style={styles.errorText}>{error}</Text>

        <Pressable style={styles.primaryButton} onPress={handleRefresh}>
          <Text style={styles.primaryButtonText}>Try again</Text>
        </Pressable>

        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  if (!hotel) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorTitle}>Hotel not found</Text>
        <Text style={styles.errorText}>This hotel may no longer be available.</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={handleRefresh} tintColor="#0F766E" />
        }
      >
        <View style={styles.hero}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={styles.backCircle}
            onPress={() => router.back()}
          >
            <Text style={styles.backCircleText}>‹</Text>
          </Pressable>

          <Text style={styles.heroIcon}>⌂</Text>
          <Text style={styles.heroLabel}>HOTEL EXPERIENCE</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.locationBadge}>
            <Text style={styles.locationBadgeText}>
              {hotel.city}, {hotel.region}
            </Text>
          </View>

          <Text style={styles.hotelName}>{hotel.name}</Text>

          <Text style={styles.address}>
            {hotel.address}, {hotel.city}, {hotel.country}
          </Text>

          {hotel.description ? <Text style={styles.description}>{hotel.description}</Text> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View hotel photos"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#E6F4F1",
              borderWidth: 1,
              borderColor: "#B8DED7",
              borderRadius: 15,
              paddingHorizontal: 16,
              paddingVertical: 15,
              marginTop: 18,
              marginBottom: 22,
              opacity: pressed ? 0.75 : 1,
            })}
            onPress={() =>
              router.push({
                pathname: "/hotels/gallery",
                params: { slug: hotel.slug },
              })
            }
          >
            <Ionicons name="images-outline" size={22} color="#0F766E" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ color: "#134E4A", fontSize: 14, fontWeight: "800" }}>
                View hotel photos
              </Text>
              <Text style={{ color: "#647C78", fontSize: 12, marginTop: 3 }}>
                {hotel.roomTypes.reduce(
                  (count, room) => count + (room.images?.length ?? 0),
                  0,
                )} photos across room types
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#0F766E" />
          </Pressable>

          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>CHECK-IN</Text>
              <Text style={styles.infoValue}>{hotel.checkInTime}</Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>CHECK-OUT</Text>
              <Text style={styles.infoValue}>{hotel.checkOutTime}</Text>
            </View>
          </View>

          <AvailabilitySearch
            hotelSlug={hotel.slug}
            onSelectRoom={(roomTypeId, search) =>
              router.push({
                pathname: '/rooms/[roomTypeId]' as never,
                params: {
                  roomTypeId,
                  hotelSlug: hotel.slug,
                  checkInDate: search.checkInDate,
                  checkOutDate: search.checkOutDate,
                  adultCount: String(search.adultCount),
                  childCount: String(search.childCount ?? 0),
                  numberOfRooms: String(search.numberOfRooms),
                },
              })
            }
          />

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Available room types</Text>
            <Text style={styles.sectionCount}>{hotel.roomTypes.length} options</Text>
          </View>

          {hotel.roomTypes.length === 0 ? (
            <View style={styles.emptyRooms}>
              <Text style={styles.emptyTitle}>No rooms available yet</Text>
              <Text style={styles.emptyDescription}>
                Room information for this hotel has not been published.
              </Text>
            </View>
          ) : (
            hotel.roomTypes.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                onSelect={() =>
                  router.push({
                    pathname: '/rooms/[roomTypeId]' as never,
                    params: { roomTypeId: room.id },
                  })
                }
              />
            ))
          )}

          {hotel.phone || hotel.email ? (
            <View style={styles.contactCard}>
              <Text style={styles.sectionTitle}>Hotel contact</Text>
              {hotel.phone ? <Text style={styles.contactText}>Phone: {hotel.phone}</Text> : null}
              {hotel.email ? <Text style={styles.contactText}>Email: {hotel.email}</Text> : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 14,
    color: '#64748B',
    fontSize: 14,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  errorText: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  primaryButton: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  backButton: {
    marginTop: 18,
    padding: 10,
  },
  backButtonText: {
    color: '#0F766E',
    fontWeight: '700',
  },
  hero: {
    height: 245,
    backgroundColor: '#134E4A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIcon: {
    color: '#FFFFFF',
    fontSize: 72,
    fontWeight: '300',
  },
  heroLabel: {
    color: '#CCFBF1',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 3,
    marginTop: 8,
  },
  backCircle: {
    position: 'absolute',
    top: 52,
    left: 20,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCircleText: {
    fontSize: 32,
    lineHeight: 36,
    color: '#134E4A',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  locationBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  locationBadgeText: {
    color: '#115E59',
    fontSize: 12,
    fontWeight: '700',
  },
  hotelName: {
    color: '#0F172A',
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '800',
    marginTop: 14,
  },
  address: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 8,
    lineHeight: 20,
  },
  description: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 23,
    marginTop: 17,
  },
  infoGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 23,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  infoValue: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 32,
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 19,
    fontWeight: '800',
  },
  sectionCount: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  roomCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    marginBottom: 14,
  },
  roomIcon: {
    width: 55,
    height: 55,
    borderRadius: 13,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roomImage: {
    width: 112,
    height: 126,
    borderRadius: 13,
    backgroundColor: '#F1F5F9',
  },
  roomIconText: {
    color: '#0F766E',
    fontSize: 27,
  },
  roomContent: {
    flex: 1,
    marginLeft: 13,
  },
  roomName: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
  },
  roomDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  roomFacts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
  },
  roomFact: {
    color: '#64748B',
    fontSize: 11,
  },
  roomPrice: {
    color: '#0F766E',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 13,
  },
  perNight: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '400',
  },
  selectButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#0F766E',
    borderRadius: 10,
    paddingHorizontal: 17,
    paddingVertical: 10,
    marginTop: 13,
  },
  selectButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.75,
  },
  emptyRooms: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyDescription: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 15,
  },
  contactText: {
    color: '#475569',
    fontSize: 13,
    marginTop: 10,
  },
});
