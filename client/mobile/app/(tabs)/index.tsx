import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useHotels } from '../../src/features/hotels/hotels.hooks';
import type { HotelSummary } from '../../src/types/hotel.types';

function formatPrice(hotel: HotelSummary): string {
  if (hotel.priceFromMinor === null) {
    return 'Contact hotel';
  }

  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: hotel.currency,
      maximumFractionDigits: 0,
    }).format(hotel.priceFromMinor / 100);
  } catch {
    return `${(hotel.priceFromMinor / 100).toFixed(2)} ${hotel.currency}`;
  }
}

export default function HomeScreen() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');

  const { hotels, total, loading, refreshing, error, refresh, search, clearSearch } = useHotels({
    limit: 10,
    sort: 'newest',
    language: 'en',
  });

  const handleSearch = () => {
    void search(searchText);
  };

  const handleClearSearch = () => {
    setSearchText('');
    void clearSearch();
  };

  const openHotel = (hotel: HotelSummary) => {
    router.push({
      pathname: '/hotels/[slug]',
      params: { slug: hotel.slug },
    });
  };

  const renderHotel = (hotel: HotelSummary) => (
    <Pressable
      key={hotel.id}
      style={({ pressed }) => [styles.hotelCard, pressed && styles.pressedCard]}
      onPress={() => openHotel(hotel)}
    >
      <View style={styles.hotelVisual}>
        <Text style={styles.hotelVisualIcon}>⌂</Text>
        <Text style={styles.hotelVisualLabel}>HOTEL</Text>
      </View>

      <View style={styles.hotelContent}>
        <View style={styles.hotelTitleRow}>
          <Text style={styles.hotelName} numberOfLines={1}>
            {hotel.name}
          </Text>
          <Text style={styles.hotelArrow}>›</Text>
        </View>

        <Text style={styles.hotelLocation} numberOfLines={1}>
          {[hotel.city, hotel.region].filter(Boolean).join(', ') || 'Location unavailable'}
        </Text>

        {hotel.description ? (
          <Text style={styles.hotelDescription} numberOfLines={2}>
            {hotel.description}
          </Text>
        ) : null}

        <View style={styles.hotelFooter}>
          <View>
            <Text style={styles.priceCaption}>Starting from</Text>
            <Text style={styles.hotelPrice}>
              {formatPrice(hotel)}
              {hotel.priceFromMinor !== null ? (
                <Text style={styles.priceSuffix}> / night</Text>
              ) : null}
            </Text>
          </View>

          <Text style={styles.roomCount}>{hotel.roomTypeCount} room types</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor="#0F766E"
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>HOTEL BOOKING APP</Text>
            <Text style={styles.brandSubtitle}>HOTEL BOOKING PLATFORM</Text>
          </View>

          <Pressable
            style={styles.profileButton}
            onPress={() => router.push('/(tabs)/profile' as never)}
            accessibilityLabel="Open profile"
          >
            <Text style={styles.profileIcon}>♙</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR NEXT STAY STARTS HERE</Text>

          <Text style={styles.heroTitle}>
            Discover places
            {'\n'}
            worth staying in.
          </Text>

          <Text style={styles.heroDescription}>
            Explore hotels, compare rooms and find a stay that feels right.
          </Text>

          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>⌕</Text>

            <TextInput
              style={styles.searchInput}
              placeholder="Search hotels or destinations"
              placeholderTextColor="#94A3B8"
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              accessibilityLabel="Search hotels or destinations"
            />

            {searchText.length > 0 ? (
              <Pressable onPress={handleClearSearch} style={styles.clearButton}>
                <Text style={styles.clearButtonText}>×</Text>
              </Pressable>
            ) : null}

            <Pressable style={styles.searchButton} onPress={handleSearch}>
              <Text style={styles.searchButtonText}>Search</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionEyebrow}>EXPLORE THE PLATFORM</Text>
              <Text style={styles.sectionTitle}>Discover hotels</Text>
            </View>

            <Pressable onPress={() => router.push('/explore' as never)}>
              <Text style={styles.seeAll}>See all hotels ›</Text>
            </Pressable>
          </View>

          {loading && hotels.length === 0 ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator size="large" color="#0F766E" />
              <Text style={styles.stateText}>Discovering available hotels...</Text>
            </View>
          ) : error && hotels.length === 0 ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateIcon}>!</Text>
              <Text style={styles.stateTitle}>Unable to load hotels</Text>
              <Text style={styles.stateText}>{error}</Text>

              <Pressable style={styles.retryButton} onPress={() => void refresh()}>
                <Text style={styles.retryButtonText}>Try again</Text>
              </Pressable>
            </View>
          ) : hotels.length === 0 ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateIcon}>⌂</Text>
              <Text style={styles.stateTitle}>
                {searchText ? 'No matching hotels' : 'No hotels available yet'}
              </Text>
              <Text style={styles.stateText}>
                {searchText
                  ? 'Try another hotel name or destination.'
                  : 'Approved and published hotels will appear here.'}
              </Text>

              {searchText ? (
                <Pressable style={styles.retryButton} onPress={handleClearSearch}>
                  <Text style={styles.retryButtonText}>Clear search</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <>
              <Text style={styles.resultsCount}>
                {total} {total === 1 ? 'hotel' : 'hotels'} available
              </Text>

              <View style={styles.hotelList}>{hotels.map(renderHotel)}</View>
            </>
          )}
        </View>

        <View style={styles.bottomNote}>
          <Text style={styles.bottomNoteTitle}>One platform. Multiple destinations.</Text>
          <Text style={styles.bottomNoteDescription}>
            Discover independently managed hotels through one convenient booking experience.
          </Text>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F7F5',
  },
  header: {
    paddingHorizontal: 22,
    paddingVertical: 19,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  brand: {
    color: '#173F35',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 2,
  },
  brandSubtitle: {
    color: '#64748B',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 3,
  },
  profileButton: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#E8F1ED',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#D6E4DC',
  },
  profileIcon: {
    fontSize: 24,
    color: '#0F766E',
  },
  hero: {
    backgroundColor: '#173F35',
    paddingHorizontal: 22,
    paddingTop: 35,
    paddingBottom: 30,
  },
  eyebrow: {
    color: '#DCC38F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 15,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1,
  },
  heroDescription: {
    color: '#D1E7E5',
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
    maxWidth: 310,
  },
  searchContainer: {
    minHeight: 58,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    marginTop: 27,
  },
  searchIcon: {
    color: '#64748B',
    fontSize: 27,
    marginRight: 7,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: '#0F172A',
    fontSize: 13,
    paddingVertical: 12,
  },
  clearButton: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  clearButtonText: {
    fontSize: 22,
    color: '#64748B',
  },
  searchButton: {
    backgroundColor: '#173F35',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  sectionEyebrow: {
    color: '#0F766E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 5,
  },
  seeAll: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '700',
    paddingBottom: 4,
  },
  resultsCount: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 13,
  },
  hotelList: {
    gap: 15,
  },
  hotelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E1E9E4',
    shadowColor: '#173F35',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  pressedCard: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  hotelVisual: {
    height: 115,
    backgroundColor: '#E8F1ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelVisualIcon: {
    fontSize: 42,
    color: '#0F766E',
  },
  hotelVisualLabel: {
    color: '#0F766E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 2,
  },
  hotelContent: {
    padding: 15,
  },
  hotelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hotelName: {
    flex: 1,
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '800',
  },
  hotelArrow: {
    color: '#0F766E',
    fontSize: 25,
    marginLeft: 8,
  },
  hotelLocation: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 5,
  },
  hotelDescription: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },
  hotelFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 14,
    paddingTop: 12,
  },
  priceCaption: {
    color: '#64748B',
    fontSize: 10,
  },
  hotelPrice: {
    color: '#0F766E',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 3,
  },
  priceSuffix: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '400',
  },
  roomCount: {
    color: '#64748B',
    fontSize: 10,
    paddingBottom: 3,
  },
  stateContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 25,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 190,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stateIcon: {
    color: '#0F766E',
    fontSize: 30,
    fontWeight: '800',
    marginBottom: 8,
  },
  stateTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateText: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  retryButton: {
    backgroundColor: '#0F766E',
    borderRadius: 9,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginTop: 15,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
  },
  bottomNote: {
    backgroundColor: '#E8F1ED',
    borderRadius: 15,
    marginHorizontal: 20,
    marginTop: 28,
    padding: 20,
  },
  bottomNoteTitle: {
    color: '#173F35',
    fontSize: 15,
    fontWeight: '800',
  },
  bottomNoteDescription: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  bottomSpacing: {
    height: 30,
  },
});
