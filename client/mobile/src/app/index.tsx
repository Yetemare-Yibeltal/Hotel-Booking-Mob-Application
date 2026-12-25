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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getHotels, type Hotel } from '../services/hotel-api';
import { getFavoriteHotelIds, saveFavoriteHotelIds } from '../services/favorites-storage';

const COLORS = {
  primary: '#173F35',
  background: '#F8FAF8',
  white: '#FFFFFF',
  text: '#17231F',
  muted: '#84918B',
  border: '#E9EEEA',
  gold: '#D5A85B',
};

const HOTEL_PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900';

export default function HomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ search?: string }>();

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
    return `From ${hotel.currency} ${amount.toLocaleString()}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Hotel Booking Platform</Text>
            <Text style={styles.headerSubtitle}>Discover your next stay</Text>
          </View>

          <View style={styles.headerLogo}>
            <Text style={styles.headerLogoText}>G.</Text>
          </View>
        </View>

        <View style={styles.intro}>
          <Text style={styles.eyebrow}>WELCOME TO HOTEL BOOKING</Text>
          <Text style={styles.title}>Find your perfect stay.</Text>
          <Text style={styles.description}>
            Explore hotels, compare accommodation options, and discover places for your next
            journey.
          </Text>
        </View>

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
            <Pressable onPress={() => setSearch('')}>
              <Text style={styles.clearButton}>×</Text>
            </Pressable>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
          {filters.map((filter) => {
            const active = selectedFilter === filter;

            return (
              <Pressable
                key={filter}
                onPress={() => setSelectedFilter(filter)}
                style={[styles.filterButton, active && styles.filterButtonActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{filter}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.resultsHeader}>
          <View>
            <Text style={styles.resultsTitle}>Discover hotels</Text>
            <Text style={styles.resultsSubtitle}>
              {loading ? 'Loading hotel listings...' : `${filteredHotels.length} hotels available`}
            </Text>
          </View>

          <Text style={styles.sortLabel}>Explore</Text>
        </View>

        {loading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateDescription}>Finding available hotels...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Unable to load hotels</Text>
            <Text style={styles.emptyDescription}>{error}</Text>

            <Pressable style={styles.resetButton} onPress={loadHotels}>
              <Text style={styles.resetButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : filteredHotels.length > 0 ? (
          filteredHotels.map((hotel) => {
            const isFavorite = favoriteIds.includes(hotel.id);

            return (
              <Pressable
                key={hotel.id}
                style={styles.hotelCard}
                onPress={() => router.push(`/hotels/${hotel.slug}`)}
              >
                <Image
                  source={{ uri: HOTEL_PLACEHOLDER_IMAGE }}
                  style={styles.hotelImage}
                  resizeMode="cover"
                />

                <Pressable
                  style={styles.favoriteButton}
                  onPress={() => toggleFavorite(hotel.id)}
                  hitSlop={8}
                >
                  <Text style={styles.favoriteIcon}>{isFavorite ? '♥' : '♡'}</Text>
                </Pressable>

                <View style={styles.hotelDetails}>
                  <View style={styles.hotelTitleRow}>
                    <Text style={styles.hotelName}>{hotel.name}</Text>
                    <Text style={styles.locationIcon}>⌖</Text>
                  </View>

                  <Text style={styles.hotelCity}>
                    {[hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ')}
                  </Text>

                  {!!hotel.description && (
                    <Text style={styles.hotelDescription} numberOfLines={2}>
                      {hotel.description}
                    </Text>
                  )}

                  <View style={styles.cardFooter}>
                    <View>
                      <Text style={styles.hotelCategory}>{hotel.roomTypeCount} ROOM TYPES</Text>
                      <Text style={styles.hotelPrice}>{formatStartingPrice(hotel)}</Text>
                    </View>

                    <Text style={styles.viewDetails}>View details →</Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>No hotels found</Text>
            <Text style={styles.emptyDescription}>Try another hotel name or destination.</Text>

            <Pressable
              style={styles.resetButton}
              onPress={() => {
                setSearch('');
                setSelectedFilter('All');
              }}
            >
              <Text style={styles.resetButtonText}>Clear filters</Text>
            </Pressable>
          </View>
        )}

        {!loading && !error && hotels.length > 0 && (
          <Text style={styles.demoNote}>
            Hotel information is provided by the platform. Images are illustrative until each hotel
            uploads its own photos.
          </Text>
        )}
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
    paddingHorizontal: 20,
    paddingBottom: 25,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 13,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backIcon: {
    color: COLORS.primary,
    fontSize: 30,
    lineHeight: 34,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },
  headerLogo: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogoText: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '900',
  },
  intro: {
    marginTop: 22,
    marginBottom: 22,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 1.8,
    fontWeight: '800',
    color: COLORS.gold,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 10,
    letterSpacing: -0.8,
  },
  description: {
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.muted,
    marginTop: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 54,
    borderRadius: 15,
    paddingHorizontal: 15,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: {
    color: COLORS.primary,
    fontSize: 24,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
  },
  clearButton: {
    color: COLORS.muted,
    fontSize: 25,
    paddingHorizontal: 5,
  },
  filters: {
    marginTop: 17,
    marginBottom: 25,
  },
  filterButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 9,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '700',
  },
  filterTextActive: {
    color: COLORS.white,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultsTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  resultsSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  sortLabel: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  hotelCard: {
    borderRadius: 18,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 17,
  },
  hotelImage: {
    height: 185,
    width: '100%',
    backgroundColor: '#E8F0EC',
  },
  favoriteButton: {
    position: 'absolute',
    top: 11,
    right: 12,
    backgroundColor: COLORS.white,
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteIcon: {
    color: COLORS.primary,
    fontSize: 23,
  },
  hotelDetails: {
    padding: 15,
  },
  hotelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hotelName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  locationIcon: {
    color: COLORS.gold,
    fontSize: 19,
    marginLeft: 8,
  },
  hotelCity: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  hotelDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 13,
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hotelCategory: {
    color: COLORS.muted,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  hotelPrice: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 5,
  },
  viewDetails: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  loadingState: {
    alignItems: 'center',
    paddingVertical: 55,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stateDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 13,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 55,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    color: COLORS.primary,
    fontSize: 40,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 13,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 7,
  },
  resetButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 18,
  },
  resetButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  demoNote: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 12,
  },
  bottomNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 11,
    paddingBottom: 9,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  navItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 58,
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
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  navTextActive: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '800',
  },
});
