import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getHotelBySlug, type Hotel } from '../../services/hotel-api';

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  primary: '#174B3A',
  primaryLight: '#E8F2ED',
  text: '#17211D',
  muted: '#84918A',
  border: '#E8EDE9',
};

function formatPrice(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export default function HotelDetailsScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadHotel() {
      if (!slug || typeof slug !== 'string') {
        setError('A valid hotel address was not provided.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');

        const result = await getHotelBySlug(slug);

        if (active) {
          setHotel(result);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load hotel information.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHotel();

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading hotel details...</Text>
      </SafeAreaView>
    );
  }

  if (error || !hotel) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar style="dark" />
        <Text style={styles.errorTitle}>Hotel unavailable</Text>
        <Text style={styles.errorMessage}>{error || 'Hotel information is not available.'}</Text>

        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const location = [hotel.address, hotel.city, hotel.region, hotel.country]
    .filter(Boolean)
    .join(', ');

  const rooms = hotel.roomTypes ?? [];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backButtonText}>‹ Back to hotels</Text>
        </Pressable>

        <View style={styles.hero}>
          <Text style={styles.hotelLabel}>HOTEL DETAILS</Text>
          <Text style={styles.hotelName}>{hotel.name}</Text>

          {location ? <Text style={styles.location}>📍 {location}</Text> : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About this hotel</Text>
          <Text style={styles.description}>
            {hotel.description || 'No hotel description is available yet.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Stay information</Text>

          <View style={styles.infoCard}>
            <InfoRow label="Check-in" value={hotel.checkInTime || 'Not specified'} />

            <View style={styles.separator} />

            <InfoRow label="Check-out" value={hotel.checkOutTime || 'Not specified'} />

            {hotel.phone ? (
              <>
                <View style={styles.separator} />
                <InfoRow label="Phone" value={hotel.phone} />
              </>
            ) : null}

            {hotel.email ? (
              <>
                <View style={styles.separator} />
                <InfoRow label="Email" value={hotel.email} />
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.roomHeading}>
            <Text style={styles.sectionTitle}>Room types</Text>
            <Text style={styles.roomCount}>{rooms.length} types</Text>
          </View>

          {rooms.length > 0 ? (
            rooms.map((room) => (
              <View key={room.id} style={styles.roomCard}>
                <Text style={styles.roomName}>{room.name}</Text>

                {room.description ? (
                  <Text style={styles.roomDescription}>{room.description}</Text>
                ) : null}

                <View style={styles.roomFacts}>
                  <Text style={styles.roomFact}>Up to {room.maxGuests} guests</Text>

                  {room.sizeSqm ? <Text style={styles.roomFact}>{room.sizeSqm} m²</Text> : null}
                </View>

                <View style={styles.roomFooter}>
                  <View>
                    <Text style={styles.price}>
                      {formatPrice(room.basePriceMinor, room.currency || hotel.currency || 'ETB')}
                    </Text>
                    <Text style={styles.priceUnit}>Per night</Text>
                  </View>

                  <Pressable
                    style={styles.bookButton}
                    onPress={() =>
                      router.push({
                        pathname: '/booking',
                        params: {
                          slug: hotel.slug,
                          hotelName: hotel.name,
                          roomTypeId: room.id,
                          roomName: room.name,
                          priceMinor: String(room.basePriceMinor),
                          currency: room.currency || hotel.currency || 'ETB',
                          maxGuests: String(room.maxGuests),
                        },
                      })
                    }
                  >
                    <Text style={styles.bookButtonText}>Book this room</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyRooms}>
              <Text style={styles.emptyTitle}>No room types available</Text>
              <Text style={styles.emptyDescription}>
                Room information has not been published for this hotel yet.
              </Text>
            </View>
          )}
        </View>

        <Text style={styles.disclaimer}>
          Availability and final pricing are verified securely when you submit your reservation.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 35,
  },
  centered: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 14,
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
  },
  errorMessage: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 22,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 11,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 12,
    paddingRight: 15,
  },
  backButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 23,
    marginTop: 12,
  },
  hotelLabel: {
    color: '#C9E2D4',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  hotelName: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 12,
  },
  location: {
    color: '#E0EDE5',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
  },
  section: {
    marginTop: 27,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 14,
  },
  description: {
    color: COLORS.muted,
    fontSize: 14,
    lineHeight: 23,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingHorizontal: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  infoLabel: {
    color: COLORS.muted,
    fontSize: 13,
  },
  infoValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  roomHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roomCount: {
    color: COLORS.muted,
    fontSize: 12,
  },
  roomCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 17,
    marginBottom: 13,
  },
  roomName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  roomDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  roomFacts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  roomFact: {
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 11,
    fontWeight: '700',
  },
  roomFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 15,
    paddingTop: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  bookButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 9,
  },
  bookButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  price: {
    color: COLORS.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  priceUnit: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  emptyRooms: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 20,
  },
  emptyTitle: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 15,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },
  disclaimer: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 20,
  },
});
