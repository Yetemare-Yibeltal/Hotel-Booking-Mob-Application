import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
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

const HERO_IMAGE = 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=1400';

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ search?: string }>();
  const { width } = useWindowDimensions();
  const isWideScreen = width >= 700;

  const [search, setSearch] = useState(typeof params.search === 'string' ? params.search : '');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filters = ['All', 'Ethiopia'];

  const loadHotels = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getHotels(1, 20);
      setHotels(response.items);
    } catch {
      setError('We could not load hotels right now. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadFavorites = async () => {
      const savedIds = await getFavoriteHotelIds();

      if (!cancelled) {
        setFavoriteIds(savedIds);
        setFavoritesLoaded(true);
      }
    };

    void loadFavorites();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void loadHotels();
  }, []);

  useEffect(() => {
    if (favoritesLoaded) {
      void saveFavoriteHotelIds(favoriteIds);
    }
  }, [favoriteIds, favoritesLoaded]);

  const filteredHotels = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return hotels.filter((hotel) => {
      const matchesSearch =
        !keyword ||
        hotel.name.toLowerCase().includes(keyword) ||
        (hotel.city ?? '').toLowerCase().includes(keyword) ||
        (hotel.region ?? '').toLowerCase().includes(keyword) ||
        (hotel.country ?? '').toLowerCase().includes(keyword);

      const matchesFilter =
        selectedFilter === 'All' || (hotel.country ?? '').toLowerCase() === 'ethiopia';

      return matchesSearch && matchesFilter;
    });
  }, [hotels, search, selectedFilter]);

  const toggleFavorite = (hotelId: string) => {
    setFavoriteIds((current) =>
      current.includes(hotelId) ? current.filter((id) => id !== hotelId) : [...current, hotelId],
    );
  };

  const formatStartingPrice = (hotel: Hotel) => {
    if (hotel.priceFromMinor === null || hotel.priceFromMinor === undefined) {
      return 'Price on request';
    }

    const amount = hotel.priceFromMinor / 100;
    return `From ${hotel.currency ?? 'ETB'} ${amount.toLocaleString()}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, isWideScreen && styles.wideContent]}
      >
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>H</Text>
          </View>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>HOTEL BOOKING</Text>
            <Text style={styles.headerSubtitle}>Discover. Stay. Enjoy.</Text>
          </View>

          <Pressable
            style={styles.headerAction}
            onPress={() => router.push('/account')}
            accessibilityRole="button"
            accessibilityLabel="Open account"
          >
            <Text style={styles.headerActionText}>♙</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Image source={{ uri: HERO_IMAGE }} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay} />

          <View style={styles.heroContent}>
            <View style={styles.heroTag}>
              <Text style={styles.heroTagText}>YOUR JOURNEY STARTS HERE</Text>
            </View>

            <Text style={styles.heroTitle}>Find a place{'\n'}to feel at home.</Text>

            <Text style={styles.heroDescription}>
              Discover welcoming stays and explore destinations for your next journey.
            </Text>

            <Pressable style={styles.heroButton} onPress={() => router.push('/explore')}>
              <Text style={styles.heroButtonText}>Explore hotels</Text>
              <Text style={styles.heroButtonArrow}>→</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.searchSection}>
          <Text style={styles.sectionEyebrow}>PLAN YOUR NEXT STAY</Text>
          <Text style={styles.searchHeading}>Where would you like to go?</Text>

          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>⌕</Text>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search hotels or destinations"
              placeholderTextColor={COLORS.muted}
              style={styles.searchInput}
              returnKeyType="search"
              autoCapitalize="none"
            />

            {search.length > 0 && (
              <Pressable
                onPress={() => setSearch('')}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <Text style={styles.clearButton}>×</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.quickInfoRow}>
          <View style={styles.quickInfoItem}>
            <Text style={styles.quickInfoIcon}>⌂</Text>
            <View>
              <Text style={styles.quickInfoTitle}>Great stays</Text>
              <Text style={styles.quickInfoSubtitle}>Explore hotels</Text>
            </View>
          </View>

          <View style={styles.quickInfoDivider} />

          <View style={styles.quickInfoItem}>
            <Text style={styles.quickInfoIcon}>♡</Text>
            <View>
              <Text style={styles.quickInfoTitle}>Your favorites</Text>
              <Text style={styles.quickInfoSubtitle}>Saved places</Text>
            </View>
          </View>
        </View>

        <View style={styles.resultsSection}>
          <View style={styles.resultsHeader}>
            <View style={styles.resultsHeadingGroup}>
              <Text style={styles.sectionEyebrow}>FIND YOUR NEXT STAY</Text>
              <Text style={styles.resultsTitle}>Discover hotels</Text>
              <Text style={styles.resultsSubtitle}>
                {loading
                  ? 'Loading hotel listings...'
                  : `${filteredHotels.length} hotels available`}
              </Text>
            </View>

            <View style={styles.resultsIcon}>
              <Text style={styles.resultsIconText}>⌖</Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            {filters.map((filter) => {
              const active = selectedFilter === filter;

              return (
                <Pressable
                  key={filter}
                  onPress={() => setSelectedFilter(filter)}
                  style={[styles.filterButton, active && styles.filterButtonActive]}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>
                    {filter === 'All' ? 'All destinations' : filter}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {loading ? (
            <View style={styles.stateCard}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.stateTitle}>Finding your next stay</Text>
              <Text style={styles.stateDescription}>
                Please wait while we load available hotels.
              </Text>
            </View>
          ) : error ? (
            <View style={styles.stateCard}>
              <Text style={styles.stateIcon}>!</Text>
              <Text style={styles.stateTitle}>Unable to load hotels</Text>
              <Text style={styles.stateDescription}>{error}</Text>

              <Pressable style={styles.primaryButton} onPress={loadHotels}>
                <Text style={styles.primaryButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : filteredHotels.length > 0 ? (
            <View style={isWideScreen ? styles.hotelGrid : undefined}>
              {filteredHotels.map((hotel) => {
                const isFavorite = favoriteIds.includes(hotel.id);

                return (
                  <Pressable
                    key={hotel.id}
                    style={[styles.hotelCard, isWideScreen && styles.hotelCardWide]}
                    onPress={() => router.push(`/hotels/${hotel.slug}`)}
                  >
                    <View style={styles.hotelImageContainer}>
                      <Image
                        source={{ uri: HOTEL_PLACEHOLDER_IMAGE }}
                        style={styles.hotelImage}
                        resizeMode="cover"
                      />

                      <View style={styles.imageLabel}>
                        <Text style={styles.imageLabelText}>HOTEL</Text>
                      </View>

                      <Pressable
                        style={styles.favoriteButton}
                        onPress={() => toggleFavorite(hotel.id)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={
                          isFavorite
                            ? `Remove ${hotel.name} from favorites`
                            : `Add ${hotel.name} to favorites`
                        }
                      >
                        <Text
                          style={[styles.favoriteIcon, isFavorite && styles.favoriteIconActive]}
                        >
                          {isFavorite ? '♥' : '♡'}
                        </Text>
                      </Pressable>
                    </View>

                    <View style={styles.hotelDetails}>
                      <View style={styles.hotelTitleRow}>
                        <Text style={styles.hotelName} numberOfLines={1}>
                          {hotel.name}
                        </Text>
                      </View>

                      <Text style={styles.hotelCity} numberOfLines={1}>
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
                          <Text style={styles.hotelCategory}>
                            {hotel.roomTypeCount ?? 0} ROOM TYPES
                          </Text>
                          <Text style={styles.hotelPrice}>{formatStartingPrice(hotel)}</Text>
                        </View>

                        <View style={styles.detailsButton}>
                          <Text style={styles.viewDetails}>Details</Text>
                          <Text style={styles.detailsArrow}>→</Text>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.stateCard}>
              <Text style={styles.emptyIcon}>⌕</Text>
              <Text style={styles.stateTitle}>No hotels found</Text>
              <Text style={styles.stateDescription}>Try another hotel name or destination.</Text>

              <Pressable
                style={styles.primaryButton}
                onPress={() => {
                  setSearch('');
                  setSelectedFilter('All');
                }}
              >
                <Text style={styles.primaryButtonText}>Clear filters</Text>
              </Pressable>
            </View>
          )}
        </View>

        {!loading && !error && hotels.length > 0 && (
          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerIcon}>ⓘ</Text>
            <Text style={styles.demoNote}>
              Hotel information is provided by the platform. Images are illustrative until each
              hotel uploads its own photos.
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>HOTEL BOOKING PLATFORM</Text>
          <Text style={styles.footerText}>Discover places. Create memories.</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomNavigation}>
        <Pressable style={styles.navItem} onPress={() => router.replace('/')}>
          <Text style={styles.navIconActive}>⌂</Text>
          <Text style={styles.navTextActive}>Home</Text>
        </Pressable>

        <Pressable style={styles.navItem} onPress={() => router.push('/explore')}>
          <Text style={styles.navIcon}>⌕</Text>
          <Text style={styles.navText}>Explore</Text>
        </Pressable>

        <Pressable style={styles.navItem} onPress={() => router.push('/favorites')}>
          <Text style={styles.navIcon}>♡</Text>
          <Text style={styles.navText}>Favorites</Text>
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
  brandMark: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: COLORS.white,
    fontSize: 23,
    fontWeight: '900',
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
    letterSpacing: 0.3,
  },
  headerAction: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionText: {
    fontSize: 22,
    color: COLORS.primary,
  },
  hero: {
    height: 275,
    borderRadius: 23,
    overflow: 'hidden',
    backgroundColor: COLORS.primaryDark,
    marginTop: 8,
  },
  heroImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 35, 27, 0.67)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 23,
    paddingVertical: 22,
  },
  heroTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 14,
  },
  heroTagText: {
    color: '#F3D9A3',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 31,
    lineHeight: 37,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  heroDescription: {
    color: '#E2EAE5',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
    maxWidth: 290,
  },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.gold,
    borderRadius: 11,
    paddingHorizontal: 15,
    paddingVertical: 11,
    marginTop: 17,
    gap: 13,
  },
  heroButtonText: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: '900',
  },
  heroButtonArrow: {
    color: COLORS.primaryDark,
    fontSize: 16,
    fontWeight: '900',
  },
  searchSection: {
    marginTop: 27,
  },
  sectionEyebrow: {
    color: COLORS.gold,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  searchHeading: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 7,
    marginBottom: 13,
    letterSpacing: -0.4,
  },
  searchContainer: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 15,
  },
  searchIcon: {
    color: COLORS.primary,
    fontSize: 25,
    marginRight: 11,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 0,
  },
  clearButton: {
    color: COLORS.muted,
    fontSize: 25,
    paddingHorizontal: 4,
  },
  quickInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 14,
    marginTop: 15,
  },
  quickInfoItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickInfoIcon: {
    color: COLORS.gold,
    fontSize: 24,
  },
  quickInfoTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },
  quickInfoSubtitle: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 3,
  },
  quickInfoDivider: {
    width: 1,
    height: 34,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  resultsSection: {
    marginTop: 30,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 17,
  },
  resultsHeadingGroup: {
    flex: 1,
  },
  resultsTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 6,
  },
  resultsSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  resultsIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultsIconText: {
    color: COLORS.primary,
    fontSize: 23,
  },
  filters: {
    paddingBottom: 17,
    gap: 9,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },
  filterTextActive: {
    color: COLORS.white,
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
    letterSpacing: 1,
  },
  favoriteButton: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteIcon: {
    color: COLORS.primary,
    fontSize: 23,
  },
  favoriteIconActive: {
    color: COLORS.danger,
  },
  hotelDetails: {
    padding: 15,
  },
  hotelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hotelName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },
  hotelCity: {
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
  hotelCategory: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  hotelPrice: {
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
  stateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 43,
    paddingHorizontal: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
  },
  stateIcon: {
    color: COLORS.danger,
    fontSize: 35,
    fontWeight: '900',
  },
  emptyIcon: {
    color: COLORS.primary,
    fontSize: 39,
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
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 11,
    marginTop: 18,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.goldLight,
    borderRadius: 11,
    padding: 12,
    marginTop: 8,
    gap: 9,
  },
  disclaimerIcon: {
    color: COLORS.gold,
    fontSize: 16,
    fontWeight: '900',
  },
  demoNote: {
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
    letterSpacing: 1.5,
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
