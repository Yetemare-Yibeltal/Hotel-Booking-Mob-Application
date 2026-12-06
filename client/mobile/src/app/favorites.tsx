
import { useCallback, useEffect, useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getHotels, type Hotel } from '../services/hotel-api';
import {
  getFavoriteHotelIds,
  saveFavoriteHotelIds,
} from '../services/favorites-storage';

const COLORS = {
  primary: '#173F35',
  background: '#F8FAF8',
  white: '#FFFFFF',
  text: '#17231F',
  muted: '#84918B',
  border: '#E9EEEA',
  gold: '#D5A85B',
  error: '#B42318',
};

const HOTEL_PLACEHOLDER_IMAGE =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900';

export default function FavoritesScreen() {
  const router = useRouter();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [savedIds, response] = await Promise.all([
        getFavoriteHotelIds(),
        getHotels(1, 100),
      ]);

      setFavoriteIds(savedIds);
      setHotels(
        response.items.filter((hotel) => savedIds.includes(hotel.id)),
      );
    } catch {
      setError(
        'We could not load your favorites. Check your connection and try again.',
      );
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
    setHotels((current) =>
      current.filter((hotel) => hotel.id !== hotelId),
    );

    try {
      await saveFavoriteHotelIds(updatedIds);
    } catch {
      setError('Unable to save your changes. Please try again.');
      void loadFavorites();
    }
  };

  const formatStartingPrice = (hotel: Hotel) => {
    if (
      hotel.priceFromMinor === null ||
      hotel.priceFromMinor === undefined
    ) {
      return 'Price on request';
    }

    return `From ${hotel.currency} ${(hotel.priceFromMinor / 100).toLocaleString()}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>My favorites</Text>
            <Text style={styles.headerSubtitle}>
              Your saved places to stay
            </Text>
          </View>

          <View style={styles.headerLogo}>
            <Text style={styles.headerLogoText}>G.</Text>
          </View>
        </View>

        {/* INTRO */}
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>YOUR COLLECTION</Text>
          <Text style={styles.title}>Places you love.</Text>
          <Text style={styles.description}>
            Keep your favorite hotels together and revisit them whenever
            you are ready to plan your next stay.
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Saved hotels</Text>
            <Text style={styles.sectionSubtitle}>
              {loading
                ? 'Loading your collection...'
                : `${hotels.length} saved ${hotels.length === 1 ? 'hotel' : 'hotels'}`}
            </Text>
          </View>

          <Text style={styles.heartIcon}>♥</Text>
        </View>

        {/* LOADING */}
        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateDescription}>
              Loading your favorite hotels...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateTitle}>Something went wrong</Text>
            <Text style={styles.stateDescription}>{error}</Text>

            <Pressable style={styles.primaryButton} onPress={loadFavorites}>
              <Text style={styles.primaryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : hotels.length > 0 ? (
          hotels.map((hotel) => (
            <View key={hotel.id} style={styles.hotelCard}>
              <Pressable
                onPress={() => router.push(`/hotels/${hotel.slug}`)}
              >
                <Image
                  source={{ uri: HOTEL_PLACEHOLDER_IMAGE }}
                  style={styles.hotelImage}
                  resizeMode="cover"
                />
              </Pressable>

              <Pressable
                style={styles.removeButton}
                onPress={() => void removeFavorite(hotel.id)}
                hitSlop={8}
              >
                <Text style={styles.removeIcon}>♥</Text>
              </Pressable>

              <Pressable
                style={styles.hotelDetails}
                onPress={() => router.push(`/hotels/${hotel.slug}`)}
              >
                <Text style={styles.hotelName}>{hotel.name}</Text>

                <Text style={styles.hotelLocation}>
                  {[hotel.city, hotel.region, hotel.country]
                    .filter(Boolean)
                    .join(', ')}
                </Text>

                {!!hotel.description && (
                  <Text style={styles.hotelDescription} numberOfLines={2}>
                    {hotel.description}
                  </Text>
                )}

                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.roomTypeLabel}>
                      {hotel.roomTypeCount} ROOM TYPES
                    </Text>
                    <Text style={styles.price}>
                      {formatStartingPrice(hotel)}
                    </Text>
                  </View>

                  <Text style={styles.viewDetails}>View details →</Text>
                </View>
              </Pressable>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <View style={styles.emptyHeartContainer}>
              <Text style={styles.emptyHeart}>♡</Text>
            </View>

            <Text style={styles.emptyTitle}>No favorites yet</Text>

            <Text style={styles.emptyDescription}>
              You have not saved any hotels yet. Explore our hotel
              collection and tap the heart icon to save places you like.
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push('/explore')}
            >
              <Text style={styles.primaryButtonText}>
                Discover hotels
              </Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.footerNote}>
          Your favorites are stored securely on this device.
        </Text>
      </ScrollView>

      {/* BOTTOM NAVIGATION */}
      <View style={styles.bottomNavigation}>
        <Pressable
          style={styles.navItem}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.navIcon}>⌂</Text>
          <Text style={styles.navText}>Home</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.push('/explore')}
        >
          <Text style={styles.navIcon}>⌕</Text>
          <Text style={styles.navText}>Explore</Text>
        </Pressable>

        <Pressable style={styles.navItem}>
          <Text style={styles.navIconActive}>♥</Text>
          <Text style={styles.navTextActive}>Favorites</Text>
        </Pressable>

        <Pressable
          style={styles.navItem}
          onPress={() => router.push('/account')}
        >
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
  headerTextContainer: {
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
    marginBottom: 28,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  heartIcon: {
    color: COLORS.gold,
    fontSize: 22,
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
  removeButton: {
    position: 'absolute',
    top: 11,
    right: 12,
    backgroundColor: COLORS.white,
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeIcon: {
    color: COLORS.primary,
    fontSize: 22,
  },
  hotelDetails: {
    padding: 15,
  },
  hotelName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  hotelLocation: {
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
  roomTypeLabel: {
    color: COLORS.muted,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: '800',
  },
  price: {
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
  stateContainer: {
    alignItems: 'center',
    paddingVertical: 55,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stateTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  stateDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 42,
    paddingHorizontal: 22,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyHeartContainer: {
    width: 70,
    height: 70,
    borderRadius: 23,
    backgroundColor: '#EDF3EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHeart: {
    color: COLORS.primary,
    fontSize: 42,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 18,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 9,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 20,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  footerNote: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 15,
    marginBottom: 10,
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
