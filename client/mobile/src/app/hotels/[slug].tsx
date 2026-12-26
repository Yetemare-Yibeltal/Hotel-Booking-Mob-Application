import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getHotelBySlug, type Hotel } from '../../services/hotel-api';

const COLORS = {
  background: '#F5F7F5',
  white: '#FFFFFF',
  primary: '#174B3A',
  primaryDark: '#10382C',
  primaryLight: '#E8F2ED',
  gold: '#D6AC62',
  goldLight: '#FBF4E8',
  text: '#17211D',
  muted: '#7C8982',
  border: '#E6EBE7',
  danger: '#B54747',
};

function formatPrice(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'ETB',
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${((amountMinor || 0) / 100).toFixed(2)} ${currency || 'ETB'}`;
  }
}

export default function HotelDetailsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 760;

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
        <View style={styles.loadingIcon}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
        <Text style={styles.loadingTitle}>Finding your hotel</Text>
        <Text style={styles.loadingText}>Please wait while we load the details.</Text>
      </SafeAreaView>
    );
  }

  if (error || !hotel) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar style="dark" />
        <View style={styles.errorIcon}>
          <Text style={styles.errorIconText}>!</Text>
        </View>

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
  const currency = hotel.currency || 'ETB';

  const lowestPrice =
    rooms.length > 0 ? Math.min(...rooms.map((room) => room.basePriceMinor)) : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.page, isWide && styles.pageWide]}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.backButtonText}>Explore hotels</Text>
          </Pressable>

          <View style={styles.hero}>
            <View style={styles.heroDecoration} />

            <View style={styles.heroContent}>
              <View style={styles.heroBadge}>
                <View style={styles.heroBadgeDot} />
                <Text style={styles.heroBadgeText}>HOTEL INFORMATION</Text>
              </View>

              <Text style={styles.hotelName}>{hotel.name}</Text>

              {location ? (
                <View style={styles.locationRow}>
                  <Text style={styles.locationIcon}>⌖</Text>
                  <Text style={styles.locationText}>{location}</Text>
                </View>
              ) : (
                <Text style={styles.locationText}>Location information not provided</Text>
              )}

              <View style={styles.heroStats}>
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatValue}>{rooms.length}</Text>
                  <Text style={styles.heroStatLabel}>Room types</Text>
                </View>

                <View style={styles.heroStatDivider} />

                <View style={styles.heroStat}>
                  <Text style={styles.heroStatValue}>{hotel.roomTypeCount ?? rooms.length}</Text>
                  <Text style={styles.heroStatLabel}>Listed categories</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.priceOverview}>
            <View style={styles.priceOverviewIcon}>
              <Text style={styles.priceOverviewIconText}>ETB</Text>
            </View>

            <View style={styles.priceOverviewContent}>
              <Text style={styles.priceOverviewLabel}>Starting price per night</Text>
              <Text style={styles.priceOverviewValue}>
                {lowestPrice !== null ? formatPrice(lowestPrice, currency) : 'Not available'}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeading
              eyebrow="WELCOME"
              title="About this hotel"
              subtitle="Get to know the place before you book."
            />

            <View style={styles.descriptionCard}>
              <Text style={styles.description}>
                {hotel.description ||
                  'Hotel information and description have not been published yet.'}
              </Text>
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeading
              eyebrow="YOUR STAY"
              title="Stay information"
              subtitle="Important details to help plan your visit."
            />

            <View style={styles.infoGrid}>
              <InfoCard icon="↓" label="CHECK-IN" value={hotel.checkInTime || 'Not specified'} />
              <InfoCard icon="↑" label="CHECK-OUT" value={hotel.checkOutTime || 'Not specified'} />
              {hotel.phone ? <InfoCard icon="☎" label="PHONE" value={hotel.phone} /> : null}
              {hotel.email ? <InfoCard icon="@" label="EMAIL" value={hotel.email} /> : null}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeading
              eyebrow="ACCOMMODATION"
              title="Choose your room"
              subtitle="Compare available room categories and nightly prices."
              right={`${rooms.length} options`}
            />

            {rooms.length > 0 ? (
              <View style={styles.roomsList}>
                {rooms.map((room, index) => {
                  const roomCurrency = room.currency || currency;

                  return (
                    <View key={room.id} style={styles.roomCard}>
                      <View style={styles.roomTop}>
                        <View style={styles.roomNumber}>
                          <Text style={styles.roomNumberText}>
                            {String(index + 1).padStart(2, '0')}
                          </Text>
                        </View>

                        <View style={styles.roomHeadingContent}>
                          <Text style={styles.roomEyebrow}>ROOM CATEGORY</Text>
                          <Text style={styles.roomName}>{room.name}</Text>
                        </View>

                        <View style={styles.roomPriceBadge}>
                          <Text style={styles.roomPriceBadgeText}>PER NIGHT</Text>
                        </View>
                      </View>

                      {room.description ? (
                        <Text style={styles.roomDescription}>{room.description}</Text>
                      ) : (
                        <Text style={styles.roomDescriptionMuted}>
                          Room description not provided.
                        </Text>
                      )}

                      <View style={styles.roomFacts}>
                        <View style={styles.roomFact}>
                          <Text style={styles.roomFactIcon}>♙</Text>
                          <Text style={styles.roomFactText}>Up to {room.maxGuests} guests</Text>
                        </View>

                        {room.maxAdults > 0 ? (
                          <View style={styles.roomFact}>
                            <Text style={styles.roomFactIcon}>♧</Text>
                            <Text style={styles.roomFactText}>{room.maxAdults} adults</Text>
                          </View>
                        ) : null}

                        {room.sizeSqm ? (
                          <View style={styles.roomFact}>
                            <Text style={styles.roomFactIcon}>▦</Text>
                            <Text style={styles.roomFactText}>{room.sizeSqm} m²</Text>
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.roomDivider} />

                      <View style={styles.roomFooter}>
                        <View style={styles.roomPriceContainer}>
                          <Text style={styles.roomPriceLabel}>Starting from</Text>
                          <Text style={styles.roomPrice}>
                            {formatPrice(room.basePriceMinor, roomCurrency)}
                          </Text>
                          <Text style={styles.roomPriceUnit}>Per room, per night</Text>
                        </View>

                        <Pressable
                          style={({ pressed }) => [
                            styles.bookButton,
                            pressed && styles.buttonPressed,
                          ]}
                          onPress={() =>
                            router.push({
                              pathname: '/booking' as any,
                              params: {
                                slug: hotel.slug,
                                hotelName: hotel.name,
                                roomTypeId: room.id,
                                roomName: room.name,
                                priceMinor: String(room.basePriceMinor),
                                currency: roomCurrency,
                                maxGuests: String(room.maxGuests),
                              },
                            })
                          }
                        >
                          <Text style={styles.bookButtonText}>Book room</Text>
                          <Text style={styles.bookButtonArrow}>→</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyRooms}>
                <View style={styles.emptyRoomsIcon}>
                  <Text style={styles.emptyRoomsIconText}>⌂</Text>
                </View>
                <Text style={styles.emptyTitle}>No room types available</Text>
                <Text style={styles.emptyDescription}>
                  Room information has not been published for this hotel yet. Please check again
                  later.
                </Text>
              </View>
            )}
          </View>

          <View style={styles.bookingNotice}>
            <Text style={styles.bookingNoticeIcon}>✓</Text>
            <View style={styles.bookingNoticeContent}>
              <Text style={styles.bookingNoticeTitle}>Booking with confidence</Text>
              <Text style={styles.bookingNoticeText}>
                Availability and final pricing are verified when you submit your reservation.
              </Text>
            </View>
          </View>

          <Text style={styles.footerText}>HOTEL BOOKING PLATFORM</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
  right,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  right?: string;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingContent}>
        <Text style={styles.sectionEyebrow}>{eyebrow}</Text>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>

      {right ? (
        <View style={styles.sectionCount}>
          <Text style={styles.sectionCountText}>{right}</Text>
        </View>
      ) : null}
    </View>
  );
}

function InfoCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoCard}>
      <View style={styles.infoCardTop}>
        <View style={styles.infoIcon}>
          <Text style={styles.infoIconText}>{icon}</Text>
        </View>
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  page: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  pageWide: {
    maxWidth: 1040,
    paddingHorizontal: 32,
  },
  centered: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  loadingIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 20,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 7,
  },
  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#FCECEC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  errorIconText: {
    color: COLORS.danger,
    fontSize: 30,
    fontWeight: '800',
  },
  errorTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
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
    paddingHorizontal: 25,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '800',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 12,
    paddingRight: 15,
    marginBottom: 8,
  },
  backArrow: {
    color: COLORS.primary,
    fontSize: 27,
    marginRight: 8,
    lineHeight: 28,
  },
  backButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    minHeight: 245,
    justifyContent: 'center',
    padding: 25,
  },
  heroDecoration: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 35,
    borderColor: 'rgba(255,255,255,0.055)',
    right: -70,
    top: -75,
  },
  heroContent: {
    zIndex: 1,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.gold,
    marginRight: 8,
  },
  heroBadgeText: {
    color: '#DDEBE2',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.7,
  },
  hotelName: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 20,
    letterSpacing: -0.6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 11,
  },
  locationIcon: {
    color: COLORS.gold,
    fontSize: 20,
    marginRight: 8,
  },
  locationText: {
    color: '#DCE9E1',
    fontSize: 13,
    lineHeight: 21,
    flex: 1,
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 25,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.17)',
  },
  heroStat: {
    paddingRight: 25,
  },
  heroStatValue: {
    color: COLORS.white,
    fontSize: 21,
    fontWeight: '900',
  },
  heroStatLabel: {
    color: '#C8DAD0',
    fontSize: 10,
    marginTop: 4,
  },
  heroStatDivider: {
    width: 1,
    height: 35,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginRight: 25,
  },
  priceOverview: {
    backgroundColor: COLORS.goldLight,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#F0E2C9',
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  priceOverviewIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#F0E1C4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  priceOverviewIconText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
  },
  priceOverviewContent: {
    flex: 1,
  },
  priceOverviewLabel: {
    color: '#89744F',
    fontSize: 11,
    fontWeight: '600',
  },
  priceOverviewValue: {
    color: COLORS.primaryDark,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  section: {
    marginTop: 34,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  sectionHeadingContent: {
    flex: 1,
  },
  sectionEyebrow: {
    color: '#A38A5D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 6,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  sectionCount: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sectionCountText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
  },
  descriptionCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 17,
    padding: 19,
  },
  description: {
    color: '#58665E',
    fontSize: 14,
    lineHeight: 25,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 15,
    width: '48%',
    flexGrow: 1,
    minWidth: 135,
  },
  infoCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },
  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  infoIconText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '900',
  },
  infoLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  infoValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 19,
  },
  roomsList: {
    gap: 15,
  },
  roomCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 19,
    padding: 18,
  },
  roomTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roomNumber: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  roomNumberText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  roomHeadingContent: {
    flex: 1,
  },
  roomEyebrow: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  roomName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 4,
  },
  roomPriceBadge: {
    backgroundColor: COLORS.goldLight,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
  },
  roomPriceBadgeText: {
    color: '#92713D',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  roomDescription: {
    color: '#647168',
    fontSize: 12,
    lineHeight: 21,
    marginTop: 15,
  },
  roomDescriptionMuted: {
    color: COLORS.muted,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 15,
  },
  roomFacts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 16,
  },
  roomFact: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roomFactIcon: {
    color: COLORS.primary,
    fontSize: 15,
    marginRight: 6,
  },
  roomFactText: {
    color: '#68756D',
    fontSize: 11,
    fontWeight: '600',
  },
  roomDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },
  roomFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  roomPriceContainer: {
    flex: 1,
  },
  roomPriceLabel: {
    color: COLORS.muted,
    fontSize: 10,
  },
  roomPrice: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 4,
  },
  roomPriceUnit: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 3,
  },
  bookButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.78,
  },
  bookButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '900',
  },
  bookButtonArrow: {
    color: COLORS.gold,
    fontSize: 17,
    marginLeft: 9,
    fontWeight: '900',
  },
  emptyRooms: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 25,
    alignItems: 'center',
  },
  emptyRoomsIcon: {
    width: 55,
    height: 55,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  emptyRoomsIconText: {
    color: COLORS.primary,
    fontSize: 27,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 9,
  },
  bookingNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 16,
    padding: 17,
    marginTop: 30,
  },
  bookingNoticeIcon: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    color: COLORS.white,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 16,
    fontWeight: '900',
    overflow: 'hidden',
    marginRight: 12,
  },
  bookingNoticeContent: {
    flex: 1,
  },
  bookingNoticeTitle: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '900',
  },
  bookingNoticeText: {
    color: '#5F7468',
    fontSize: 11,
    lineHeight: 19,
    marginTop: 5,
  },
  footerText: {
    color: '#A0AAA3',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 30,
  },
});
