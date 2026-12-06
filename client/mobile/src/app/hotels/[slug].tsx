import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:4000/api/v1';

type RoomType = {
  id: string;
  name: string;
  description?: string | null;
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  maxGuests: number;
  bedConfig?: unknown;
  sizeSqm?: number | null;
};

type Hotel = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  email?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  currency?: string;
  roomTypes: RoomType[];
};

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  primary: '#174B3A',
  primaryLight: '#E8F2ED',
  text: '#17211D',
  muted: '#84918A',
  border: '#E8EDE9',
  error: '#B42318',
};

function formatPrice(amountMinor: number, currency: string) {
  const amount = amountMinor / 100;

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function HotelDetailsScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug || typeof slug !== 'string') {
      setError('A valid hotel address was not provided.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadHotel() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(`${API_BASE_URL}/hotels/${encodeURIComponent(slug)}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('This hotel could not be found.');
          }

          throw new Error(`Unable to load hotel information (${response.status}).`);
        }

        const data: Hotel = await response.json();

        setHotel(data);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }

        setError(
          err instanceof Error ? err.message : 'Something went wrong while loading this hotel.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadHotel();

    return () => controller.abort();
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
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Check-in</Text>
              <Text style={styles.infoValue}>{hotel.checkInTime || 'Not specified'}</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Check-out</Text>
              <Text style={styles.infoValue}>{hotel.checkOutTime || 'Not specified'}</Text>
            </View>

            {hotel.phone ? (
              <>
                <View style={styles.separator} />
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Phone</Text>
                  <Text style={styles.infoValue}>{hotel.phone}</Text>
                </View>
              </>
            ) : null}

            {hotel.email ? (
              <>
                <View style={styles.separator} />
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{hotel.email}</Text>
                </View>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.roomHeading}>
            <Text style={styles.sectionTitle}>Available room types</Text>
            <Text style={styles.roomCount}>{hotel.roomTypes?.length || 0} types</Text>
          </View>

          {hotel.roomTypes?.length ? (
            hotel.roomTypes.map((room) => (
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
          Room information and prices are provided by the hotel. Booking functionality will be
          connected after the booking API is implemented.
        </Text>
      </ScrollView>
    </SafeAreaView>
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
