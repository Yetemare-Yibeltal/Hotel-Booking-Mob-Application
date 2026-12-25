import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getHotels, type Hotel } from '../services/hotel-api';
import { getFavoriteHotelIds, saveFavoriteHotelIds } from '../services/favorites-storage';

const COLORS = {
  primary: '#174B3A',
  primaryDark: '#10382C',
  primaryLight: '#E8F1EC',
  background: '#F5F7F4',
  white: '#FFFFFF',
  text: '#17251F',
  muted: '#7C8982',
  border: '#E5EBE6',
  gold: '#C49A45',
  goldLight: '#F6EEDC',
  danger: '#B94B4B',
};

const HOTEL_PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200';

export default function FavoritesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWideScreen = width >= 700;

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [savedIds, response] = await Promise.all([getFavoriteHotelIds(), getHotels(1, 100)]);

      setFavoriteIds(savedIds);
      setHotels(response.items.filter((hotel) => savedIds.includes(hotel.id)));
    } catch {
      setError('We could not load your favorites. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites();
    }, [loadFavorites]),
  );

  const removeFavorite = async (hotelId: string) => {
    const updatedIds = favoriteIds.filter((id) => id !== hotelId);

    setFavoriteIds(updatedIds);
    setHotels((current) => current.filter((hotel) => hotel.id !== hotelId));

    try {
      await saveFavoriteHotelIds(updatedIds);
    } catch {
      setError('Unable to save your changes. Please try again.');
      void loadFavorites();
    }
  };

  const formatStartingPrice = (hotel: Hotel) => {
    if (hotel.priceFromMinor === null || hotel.priceFromMinor === undefined) {
      return 'Price on request';
    }

    return `From ${hotel.currency ?? 'ETB'} ${(hotel.priceFromMinor / 100).toLocaleString()}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, isWideScreen && styles.wideContent]}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>My favorites</Text>
            <Text style={styles.headerSubtitle}>Your personal collection</Text>
          </View>

          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>H</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroDecorCircle} />
          <View style={styles.heroContent}>
            <View style={styles.heroTag}>
              <Text style={styles.heroTagText}>YOUR COLLECTION</Text>
            </View>

            <Text style={styles.heroTitle}>Places you love.</Text>

            <Text style={styles.heroDescription}>
              Keep your favorite hotels together and revisit them whenever you are ready to plan
              your next stay.
            </Text>

            <View style={styles.heroCount}>
              <Text style={styles.heroCountNumber}>{loading ? '—' : hotels.length}</Text>
              <Text style={styles.heroCountLabel}>
                {hotels.length === 1 ? 'SAVED HOTEL' : 'SAVED HOTELS'}
              </Text>
            </View>
          </View>

          <View style={styles.heroHeart}>
            <Text style={styles.heroHeartText}>♥</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeadingGroup}>
            <Text style={styles.sectionEyebrow}>YOUR PERSONAL LIST</Text>
            <Text style={styles.sectionTitle}>Saved hotels</Text>
            <Text style={styles.sectionSubtitle}>
              {loading
                ? 'Loading your collection...'
                : `${hotels.length} ${hotels.length === 1 ? 'place' : 'places'} saved for later`}
            </Text>
          </View>

          <View style={styles.sectionIcon}>
            <Text style={styles.sectionIconText}>♡</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateTitle}>Loading your collection</Text>
            <Text style={styles.stateDescription}>
              Please wait while we find your saved hotels.
            </Text>
          </View>
        ) : error ? (
          <View style={styles.stateContainer}>
            <Text style={styles.errorIcon}>!</Text>
            <Text style={styles.stateTitle}>Something went wrong</Text>
            <Text style={styles.stateDescription}>{error}</Text>

            <Pressable style={styles.primaryButton} onPress={() => void loadFavorites()}>
              <Text style={styles.primaryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : hotels.length > 0 ? (
          <View style={isWideScreen ? styles.hotelGrid : undefined}>
            {hotels.map((hotel) => (
              <View key={hotel.id} style={[styles.hotelCard, isWideScreen && styles.hotelCardWide]}>
                <Pressable
                  onPress={() => router.push(`/hotels/${hotel.slug}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${hotel.name}`}
                >
                  <View style={styles.hotelImageContainer}>
                    <Image
                      source={{ uri: HOTEL_PLACEHOLDER_IMAGE }}
                      style={styles.hotelImage}
                      resizeMode="cover"
                    />

                    <View style={styles.imageLabel}>
                      <Text style={styles.imageLabelText}>SAVED HOTEL</Text>
                    </View>
                  </View>
                </Pressable>

                <Pressable
                  style={styles.removeButton}
                  onPress={() => void removeFavorite(hotel.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${hotel.name} from favorites`}
                >
                  <Text style={styles.removeIcon}>♥</Text>
                </Pressable>

                <Pressable
                  style={styles.hotelDetails}
                  onPress={() => router.push(`/hotels/${hotel.slug}`)}
                >
                  <Text style={styles.hotelName} numberOfLines={1}>
                    {hotel.name}
                  </Text>

                  <Text style={styles.hotelLocation} numberOfLines={1}>
                    ⌖{' '}
                    {[hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ') ||
                      'Location not provided'}
                  </Text>

                  {!!hotel.description && (
                    <Text style={styles.hotelDescription} numberOfLines={2}>
                      {hotel.description}
                    </Text>
                  )}

                  <View style={styles.cardDivider} />

                  <View style={styles.cardFooter}>
                    <View style={styles.priceContainer}>
                      <Text style={styles.roomTypeLabel}>
                        {hotel.roomTypeCount ?? 0} ROOM TYPES
                      </Text>
                      <Text style={styles.price}>{formatStartingPrice(hotel)}</Text>
                    </View>

                    <View style={styles.detailsButton}>
                      <Text style={styles.viewDetails}>Details</Text>
                      <Text style={styles.detailsArrow}>→</Text>
                    </View>
                  </View>
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyHeartContainer}>
              <Text style={styles.emptyHeart}>♡</Text>
            </View>

            <Text style={styles.emptyEyebrow}>YOUR COLLECTION STARTS HERE</Text>
            <Text style={styles.emptyTitle}>No favorites yet</Text>

            <Text style={styles.emptyDescription}>
              You have not saved any hotels yet. Explore our hotel collection and tap the heart icon
              to save places you like.
            </Text>

            <Pressable style={styles.primaryButton} onPress={() => router.push('/explore')}>
              <Text style={styles.primaryButtonText}>Discover hotels →</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.footerNoteContainer}>
          <Text style={styles.footerNoteIcon}>ⓘ</Text>
          <Text style={styles.footerNote}>
            Your favorites are stored on this device and can be revisited whenever you return.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>HOTEL BOOKING PLATFORM</Text>
          <Text style={styles.footerText}>Discover places. Create memories.</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomNavigation}>
        <Pressable style={styles.navItem} onPress={() => router.replace('/')}>
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.navText}>Home</Text>
        </Pressable>

        <Pressable style={styles.navItem} onPress={() => router.push('/explore')}>
          <Text style={styles.navIcon}>⌕</Text>
          <Text style={styles.navText}>Explore</Text>
        </Pressable>

        <Pressable style={styles.navItem}>
          <Text style={styles.navIconActive}>♥</Text>
          <Text style={styles.navTextActive}>Favorites</Text>
        </Pressable>

        <Pressable style={styles.navItem} onPress={() => router.push('/account')}>
          <Text style={styles.navIcon}>♙</Text>
          <Text style={styles.navText}>Account</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  wideContent: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 1050,
    paddingHorizontal: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    gap: 12,
  },
  backButton: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    color: COLORS.primary,
    fontSize: 30,
    lineHeight: 34,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  brandMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
  },
  hero: {
    minHeight: 220,
    borderRadius: 22,
    backgroundColor: COLORS.primaryDark,
    overflow: 'hidden',
    marginTop: 9,
    marginBottom: 29,
  },
  heroDecorCircle: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.055)',
    right: -65,
    top: -75,
  },
  heroContent: {
    padding: 22,
    paddingRight: 90,
  },
  heroTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  heroTagText: {
    color: '#EBD4A7',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.7,
    marginTop: 15,
  },
  heroDescription: {
    color: '#DCE8E1',
    fontSize: 11,
    lineHeight: 18,
    marginTop: 8,
  },
  heroCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 18,
  },
  heroCountNumber: {
    color: '#F0D49B',
    fontSize: 25,
    fontWeight: '900',
  },
  heroCountLabel: {
    color: '#E3EAE5',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  heroHeart: {
    position: 'absolute',
    right: 20,
    top: 78,
    width: 62,
    height: 62,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroHeartText: {
    color: '#EBD4A7',
    fontSize: 34,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  sectionHeadingGroup: {
    flex: 1,
  },
  sectionEyebrow: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 6,
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },
  sectionIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIconText: {
    color: COLORS.gold,
    fontSize: 25,
  },
  hotelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  hotelCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  hotelCardWide: {
    width: '48.8%',
  },
  hotelImageContainer: {
    height: 185,
    backgroundColor: '#E6EDE8',
  },
  hotelImage: {
    width: '100%',
    height: '100%',
  },
  imageLabel: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(23,75,58,0.9)',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  imageLabelText: {
    color: COLORS.white,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  removeButton: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    color: COLORS.danger,
    fontSize: 22,
  },
  hotelDetails: {
    padding: 15,
  },
  hotelName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  hotelLocation: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 7,
  },
  hotelDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 14,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  priceContainer: {
    flex: 1,
  },
  roomTypeLabel: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  price: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 5,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 5,
  },
  viewDetails: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '900',
  },
  detailsArrow: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
  },
  stateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 22,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorIcon: {
    color: COLORS.danger,
    fontSize: 36,
    fontWeight: '900',
  },
  stateTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    marginTop: 13,
    textAlign: 'center',
  },
  stateDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 9,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 43,
    paddingHorizontal: 22,
    backgroundColor: COLORS.white,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyHeartContainer: {
    width: 75,
    height: 75,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHeart: {
    color: COLORS.primary,
    fontSize: 44,
  },
  emptyEyebrow: {
    color: COLORS.gold,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginTop: 20,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 8,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 9,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 11,
    marginTop: 19,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '900',
  },
  footerNoteContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.goldLight,
    borderRadius: 11,
    padding: 12,
    marginTop: 13,
    gap: 9,
  },
  footerNoteIcon: {
    color: COLORS.gold,
    fontSize: 15,
  },
  footerNote: {
    flex: 1,
    color: '#786A4D',
    fontSize: 9,
    lineHeight: 15,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 27,
    paddingBottom: 12,
  },
  footerBrand: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 6,
  },
  bottomNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 9,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 58,
    minHeight: 40,
  },
  navIcon: {
    fontSize: 22,
    color: COLORS.muted,
  },
  navIconActive: {
    fontSize: 22,
    color: COLORS.primary,
  },
  navText: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: '600',
  },
  navTextActive: {
    fontSize: 9,
    color: COLORS.primary,
    fontWeight: '900',
  },
});
