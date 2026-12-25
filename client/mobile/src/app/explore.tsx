import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';

import { getHotels, type Hotel } from '../services/hotel-api';
import {
  getFavoriteHotelIds,
  saveFavoriteHotelIds,
} from '../services/favorites-storage';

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

const CATEGORIES = ['All', 'Luxury', 'Resort', 'Business', 'Budget'];

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900';

function formatPrice(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function getHotelCategory(hotel: Hotel): string {
  const text = `${hotel.name} ${hotel.description ?? ''}`.toLowerCase();

  if (text.includes('luxury') || text.includes('premium')) {
    return 'Luxury';
  }

  if (text.includes('resort') || text.includes('lake')) {
    return 'Resort';
  }

  if (text.includes('business') || text.includes('conference')) {
    return 'Business';
  }

  return 'Budget';
}

export default function ExploreScreen() {
  const router = useRouter();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadFavorites() {
      const savedIds = await getFavoriteHotelIds();

      if (!cancelled) {
        setFavoriteIds(savedIds);
        setFavoritesLoaded(true);
      }
    }

    void loadFavorites();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (favoritesLoaded) {
      void saveFavoriteHotelIds(favoriteIds);
    }
  }, [favoriteIds, favoritesLoaded]);

  useEffect(() => {
    let active = true;

    async function loadHotels() {
      try {
        setLoading(true);
        setError('');

        const response = await getHotels(1, 50);

        if (active) {
          setHotels(response.items ?? []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load hotels. Please try again.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHotels();

    return () => {
      active = false;
    };
  }, []);

  const filteredHotels = useMemo(() => {
    const query = search.trim().toLowerCase();

    return hotels.filter((hotel) => {
      const searchableText = [
        hotel.name,
        hotel.description,
        hotel.city,
        hotel.region,
        hotel.country,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);

      const matchesCategory =
        selectedCategory === 'All' || getHotelCategory(hotel) === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [hotels, search, selectedCategory]);

  const toggleFavorite = (hotelId: string) => {
    setFavoriteIds((current) =>
      current.includes(hotelId)
        ? current.filter((id) => id !== hotelId)
        : [...current, hotelId],
    );
  };

  const retryLoading = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await getHotels(1, 50);
      setHotels(response.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotels. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>HOTEL BOOKING PLATFORM</Text>
            <Text style={styles.heading}>Explore stays</Text>
          </View>

          <View style={styles.profileCircle}>
            <Text style={styles.profileInitial}>G</Text>
          </View>
        </View>

        <Text style={styles.description}>Find a place that feels like home.</Text>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Search hotels or destinations"
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Text style={styles.clearSearch}>✕</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Discover hotels</Text>
          <Text style={styles.resultCount}>{filteredHotels.length} results</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {CATEGORIES.map((category) => {
            const selected = selectedCategory === category;

            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[styles.categoryButton, selected && styles.categoryButtonSelected]}
              >
                <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateText}>Finding hotels for you...</Text>
          </View>
        ) : error ? (
          <View style={styles.stateContainer}>
            <Text style={styles.stateIcon}>!</Text>
            <Text style={styles.emptyTitle}>Unable to load hotels</Text>
            <Text style={styles.stateText}>{error}</Text>

            <Pressable style={styles.primaryButton} onPress={retryLoading}>
              <Text style={styles.primaryButtonText}>Try again</Text>
            </Pressable>
          </View>
        ) : filteredHotels.length > 0 ? (
          <View style={styles.hotelList}>
            {filteredHotels.map((hotel) => {
              const isFavorite = favoriteIds.includes(hotel.id);
              const location = [hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ');

              return (
                <Pressable
                  key={hotel.id}
                  style={styles.hotelCard}
                  onPress={() =>
                    router.push({
                      pathname: '/hotels/[slug]',
                      params: { slug: hotel.slug },
                    })
                  }
                >
                  <View style={styles.imageContainer}>
                    <Image
                      source={{ uri: FALLBACK_IMAGE }}
                      style={styles.hotelImage}
                      resizeMode="cover"
                    />

                    <Pressable
                      onPress={(event) => {
                        event.stopPropagation();
                        toggleFavorite(hotel.id);
                      }}
                      style={styles.favoriteButton}
                      accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <Text style={[styles.favoriteIcon, isFavorite && styles.favoriteActive]}>
                        {isFavorite ? '♥' : '♡'}
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.hotelInfo}>
                    <View style={styles.hotelTitleRow}>
                      <Text style={styles.hotelName}>{hotel.name}</Text>
                      <Text style={styles.hotelCategory}>{getHotelCategory(hotel)}</Text>
                    </View>

                    {location ? <Text style={styles.hotelLocation}>📍 {location}</Text> : null}

                    <View style={styles.hotelFooter}>
                      <View>
                        {hotel.priceFromMinor != null ? (
                          <Text style={styles.price}>
                            {formatPrice(hotel.priceFromMinor, hotel.currency || 'ETB')}
                            <Text style={styles.priceUnit}> / night</Text>
                          </Text>
                        ) : (
                          <Text style={styles.priceUnavailable}>Price on request</Text>
                        )}
                      </View>

                      <Text style={styles.viewButtonText}>View details →</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.stateContainer}>
            <Text style={styles.stateIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>No hotels found</Text>
            <Text style={styles.stateText}>Try another search or select a different category.</Text>

            <Pressable
              style={styles.primaryButton}
              onPress={() => {
                setSearch('');
                setSelectedCategory('All');
              }}
            >
              <Text style={styles.primaryButtonText}>Clear filters</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>Hotel Booking Platform</Text>
          <Text style={styles.footerText}>Discover places. Create memories.</Text>
          <Text style={styles.footerCopyright}>© 2026 Hotel Booking Platform Platform</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 5,
  },
  heading: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '800',
  },
  profileCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  description: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 8,
    marginBottom: 22,
  },
  searchContainer: {
    height: 54,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  searchIcon: {
    fontSize: 27,
    color: COLORS.primary,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
  },
  clearSearch: {
    color: COLORS.muted,
    fontSize: 18,
    padding: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 15,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },
  resultCount: {
    color: COLORS.muted,
    fontSize: 12,
  },
  categoryList: {
    gap: 9,
    paddingBottom: 20,
  },
  categoryButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  categoryTextSelected: {
    color: COLORS.white,
  },
  hotelList: {
    gap: 18,
  },
  hotelCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  imageContainer: {
    height: 190,
    position: 'relative',
  },
  hotelImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primaryLight,
  },
  favoriteButton: {
    position: 'absolute',
    top: 13,
    right: 13,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteIcon: {
    color: COLORS.text,
    fontSize: 24,
  },
  favoriteActive: {
    color: '#D9485F',
  },
  hotelInfo: {
    padding: 15,
  },
  hotelTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  hotelName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  hotelCategory: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
  hotelLocation: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 9,
  },
  hotelFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 17,
    gap: 8,
  },
  price: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '800',
  },
  priceUnit: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '400',
  },
  priceUnavailable: {
    color: COLORS.muted,
    fontSize: 12,
  },
  viewButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  stateContainer: {
    alignItems: 'center',
    paddingVertical: 45,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    borderRadius: 18,
  },
  stateIcon: {
    color: COLORS.muted,
    fontSize: 38,
    fontWeight: '700',
  },
  stateText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 10,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
    marginTop: 18,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
  footer: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 35,
    paddingTop: 25,
  },
  footerTitle: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 7,
  },
  footerCopyright: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 15,
  },
});
