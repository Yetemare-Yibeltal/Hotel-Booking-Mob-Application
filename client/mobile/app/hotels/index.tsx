import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { useHotels } from '../../src/features/hotels/hotels.hooks';
import type { HotelSummary } from '../../src/types/hotel.types';

function formatPrice(amountMinor: number, currency: string, isAm: boolean) {
  try {
    return new Intl.NumberFormat(isAm ? 'am-ET' : 'en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

function HotelCard({
  hotel,
  isAm,
  onPress,
}: {
  hotel: HotelSummary;
  isAm: boolean;
  onPress: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${hotel.name}, ${hotel.city}`}
      onPress={onPress}
      style={({ pressed }) => [styles.hotelCard, pressed && styles.pressed]}
    >
      <View style={styles.cardTop}>
        <View style={styles.hotelIcon}>
          <Ionicons name="business-outline" size={27} color="#0F766E" />
        </View>

        <View style={styles.hotelIdentity}>
          <Text style={styles.hotelName} numberOfLines={2}>
            {hotel.name}
          </Text>

          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={14} color="#0F766E" />
            <Text style={styles.locationText} numberOfLines={2}>
              {[hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ')}
            </Text>
          </View>
        </View>

        <Ionicons name="chevron-forward" size={21} color="#849493" />
      </View>

      {hotel.description ? (
        <View style={styles.descriptionContainer}>
          <Text style={styles.description} numberOfLines={expanded ? undefined : 3}>
            {hotel.description}
          </Text>

          {hotel.description.length > 120 ? (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                setExpanded((current) => !current);
              }}
              accessibilityRole="button"
            >
              <Text style={styles.moreText}>
                {expanded ? (isAm ? 'ያነሰ አሳይ' : 'Show less') : isAm ? 'ተጨማሪ አሳይ' : 'Read more'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.cardDivider} />

      <View style={styles.cardFooter}>
        <View style={styles.hotelFact}>
          <Ionicons name="bed-outline" size={17} color="#0F766E" />
          <View>
            <Text style={styles.factValue}>{hotel.roomTypeCount}</Text>
            <Text style={styles.factLabel}>{isAm ? 'የክፍል ዓይነቶች' : 'Room types'}</Text>
          </View>
        </View>

        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>{isAm ? 'የሚጀምረው ከ' : 'Starting from'}</Text>
          <Text style={styles.priceValue}>
            {hotel.priceFromMinor !== null
              ? formatPrice(hotel.priceFromMinor, hotel.currency, isAm)
              : isAm
                ? 'ዋጋ የለም'
                : 'Price unavailable'}
          </Text>
        </View>
      </View>

      <View style={styles.detailsLink}>
        <Text style={styles.detailsLinkText}>
          {isAm ? 'የሆቴሉን ዝርዝር ይመልከቱ' : 'Explore hotel details'}
        </Text>
        <Ionicons name="arrow-forward" size={16} color="#0F766E" />
      </View>
    </Pressable>
  );
}

export default function HotelDirectoryScreen() {
  const router = useRouter();
  const { language, isLanguageReady } = useAppLanguage();
  const isAm = language === 'am';

  const [searchText, setSearchText] = useState('');

  const {
    hotels,
    total,
    totalPages,
    page,
    loading,
    refreshing,
    error,
    refresh,
    search,
    clearSearch,
    nextPage,
    previousPage,
  } = useHotels({
    language,
    limit: 8,
    sort: 'name',
  });

  const copy = {
    eyebrow: isAm ? 'የጉዞ መዳረሻዎች' : 'DISCOVER YOUR NEXT STAY',
    title: isAm ? 'ሆቴሎችን ያስሱ' : 'Explore Hotels',
    subtitle: isAm
      ? 'የሚቀጥለውን ቆይታዎን የሚስማማ ሆቴል ያግኙ።'
      : 'Discover hotels and find a place for your next stay.',
    searchPlaceholder: isAm ? 'በሆቴል ስም ወይም በከተማ ይፈልጉ' : 'Search by hotel name or city',
    results: isAm ? 'የተገኙ ሆቴሎች' : 'Hotel results',
    available: isAm ? 'የሚገኙ ሆቴሎች' : 'available hotels',
    loading: isAm ? 'ሆቴሎችን በመጫን ላይ...' : 'Loading hotels...',
    errorTitle: isAm ? 'ሆቴሎችን መጫን አልተቻለም' : 'Unable to load hotels',
    retry: isAm ? 'እንደገና ይሞክሩ' : 'Try again',
    emptyTitle: isAm ? 'ምንም ሆቴል አልተገኘም' : 'No hotels found',
    emptyDescription: isAm
      ? 'የፍለጋ ቃልዎን ይቀይሩ ወይም ያጽዱ።'
      : 'Try another search term or clear your search.',
    clear: isAm ? 'ፍለጋን አጽዳ' : 'Clear search',
    previous: isAm ? 'ቀዳሚ' : 'Previous',
    next: isAm ? 'ቀጣይ' : 'Next',
    page: isAm ? 'ገጽ' : 'Page',
    of: isAm ? 'ከ' : 'of',
    footer: isAm ? 'ለቀጣይ ቆይታዎ ተስማሚ ቦታ ያግኙ።' : 'Find the right place for your next stay.',
  };

  const handleSearch = useCallback(
    (value: string) => {
      setSearchText(value);
      void search(value);
    },
    [search],
  );

  const handleClear = useCallback(() => {
    setSearchText('');
    void clearSearch();
  }, [clearSearch]);

  const openHotel = (hotel: HotelSummary) => {
    router.push({
      pathname: '/hotels/[slug]',
      params: { slug: hotel.slug },
    });
  };

  if (!isLanguageReady) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0F766E" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor="#0F766E"
            colors={['#0F766E']}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="business-outline" size={25} color="#FFFFFF" />
          </View>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
            <Text style={styles.heading}>{copy.title}</Text>
          </View>

          <View style={styles.headerDecoration}>
            <Ionicons name="compass-outline" size={25} color="#0F766E" />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="bed-outline" size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>{copy.title}</Text>
          <Text style={styles.heroDescription}>{copy.subtitle}</Text>

          <View style={styles.heroBottom}>
            <Ionicons name="shield-checkmark-outline" size={17} color="#BCE8DF" />
            <Text style={styles.heroBottomText}>
              {isAm ? 'የታተሙ ሆቴሎችን ያስሱ' : 'Explore published hotels'}
            </Text>
          </View>
        </View>

        <View style={styles.searchCard}>
          <Ionicons name="search-outline" size={21} color="#0F766E" />

          <TextInput
            value={searchText}
            onChangeText={handleSearch}
            placeholder={copy.searchPlaceholder}
            placeholderTextColor="#94A3A8"
            style={styles.searchInput}
            returnKeyType="search"
            autoCapitalize="none"
            accessibilityLabel={copy.searchPlaceholder}
          />

          {searchText.length > 0 ? (
            <Pressable
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel={copy.clear}
              hitSlop={10}
            >
              <Ionicons name="close-circle" size={21} color="#81918F" />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.resultsHeader}>
          <View>
            <Text style={styles.sectionTitle}>{copy.results}</Text>
            <Text style={styles.sectionSubtitle}>
              {loading ? copy.loading : `${total} ${copy.available}`}
            </Text>
          </View>

          <View style={styles.resultsIcon}>
            <Ionicons name="list-outline" size={19} color="#0F766E" />
          </View>
        </View>

        {loading && hotels.length === 0 ? (
          <View style={styles.stateCard}>
            <ActivityIndicator size="large" color="#0F766E" />
            <Text style={styles.stateText}>{copy.loading}</Text>
          </View>
        ) : error && hotels.length === 0 ? (
          <View style={styles.stateCard}>
            <Ionicons name="cloud-offline-outline" size={42} color="#C66C55" />
            <Text style={styles.stateTitle}>{copy.errorTitle}</Text>
            <Text style={styles.stateText}>{error}</Text>

            <Pressable style={styles.primaryButton} onPress={() => void refresh()}>
              <Ionicons name="refresh" size={17} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>{copy.retry}</Text>
            </Pressable>
          </View>
        ) : hotels.length === 0 ? (
          <View style={styles.stateCard}>
            <Ionicons name="search-outline" size={43} color="#0F766E" />
            <Text style={styles.stateTitle}>{copy.emptyTitle}</Text>
            <Text style={styles.stateText}>{copy.emptyDescription}</Text>

            {searchText.length > 0 ? (
              <Pressable style={styles.primaryButton} onPress={handleClear}>
                <Text style={styles.primaryButtonText}>{copy.clear}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <>
            {error ? (
              <View style={styles.inlineError}>
                <Ionicons name="alert-circle-outline" size={17} color="#B45309" />
                <Text style={styles.inlineErrorText}>{error}</Text>
                <Pressable onPress={() => void refresh()}>
                  <Text style={styles.retryText}>{copy.retry}</Text>
                </Pressable>
              </View>
            ) : null}

            {hotels.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                isAm={isAm}
                onPress={() => openHotel(hotel)}
              />
            ))}

            {totalPages > 1 ? (
              <View style={styles.pagination}>
                <Pressable
                  accessibilityRole="button"
                  disabled={page <= 1 || loading}
                  onPress={() => void previousPage()}
                  style={[styles.pageButton, (page <= 1 || loading) && styles.disabledButton]}
                >
                  <Ionicons name="chevron-back" size={17} color="#0F766E" />
                  <Text style={styles.pageButtonText}>{copy.previous}</Text>
                </Pressable>

                <Text style={styles.pageIndicator}>
                  {copy.page} {page} {copy.of} {totalPages}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  disabled={page >= totalPages || loading}
                  onPress={() => void nextPage()}
                  style={[
                    styles.pageButton,
                    (page >= totalPages || loading) && styles.disabledButton,
                  ]}
                >
                  <Text style={styles.pageButtonText}>{copy.next}</Text>
                  <Ionicons name="chevron-forward" size={17} color="#0F766E" />
                </Pressable>
              </View>
            ) : null}
          </>
        )}

        <View style={styles.footer}>
          <Ionicons name="earth-outline" size={26} color="#0F766E" />
          <Text style={styles.footerTitle}>Hotel Booking Platform</Text>
          <Text style={styles.footerText}>{copy.footer}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F8F8',
  },
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 45,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: '#0F766E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  heading: {
    color: '#172B35',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 3,
  },
  headerDecoration: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#E4F1EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: '#134E4A',
    borderRadius: 22,
    padding: 22,
    marginBottom: 19,
  },
  heroIcon: {
    width: 53,
    height: 53,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.13)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  heroDescription: {
    color: '#D1E9E4',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 17,
    gap: 8,
  },
  heroBottomText: {
    color: '#BCE8DF',
    fontSize: 11,
    fontWeight: '600',
  },
  searchCard: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1EAE8',
    borderRadius: 15,
    paddingHorizontal: 15,
    marginBottom: 25,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    color: '#172B35',
    fontSize: 13,
    paddingVertical: 13,
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  sectionTitle: {
    color: '#172B35',
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: '#81918F',
    fontSize: 11,
    marginTop: 4,
  },
  resultsIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: '#E5F1EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: '#E6ECEB',
    padding: 16,
    marginBottom: 14,
  },
  pressed: {
    opacity: 0.8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hotelIcon: {
    width: 53,
    height: 53,
    borderRadius: 16,
    backgroundColor: '#E6F3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelIdentity: {
    flex: 1,
  },
  hotelName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#172B35',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
  },
  locationText: {
    color: '#71817F',
    fontSize: 11,
    flex: 1,
  },
  descriptionContainer: {
    marginTop: 15,
  },
  description: {
    fontSize: 12,
    color: '#647775',
    lineHeight: 19,
  },
  moreText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 6,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#EDF1F0',
    marginVertical: 15,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hotelFact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  factValue: {
    color: '#172B35',
    fontSize: 14,
    fontWeight: '800',
  },
  factLabel: {
    color: '#81918F',
    fontSize: 10,
    marginTop: 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    color: '#81918F',
    fontSize: 10,
  },
  priceValue: {
    color: '#0F766E',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 3,
  },
  detailsLink: {
    borderTopWidth: 1,
    borderTopColor: '#EDF1F0',
    marginTop: 14,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailsLinkText: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '700',
  },
  stateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 27,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6ECEB',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F8F8',
  },
  stateTitle: {
    color: '#172B35',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 13,
    textAlign: 'center',
  },
  stateText: {
    color: '#81918F',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 9,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 18,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  inlineError: {
    backgroundColor: '#FFF7ED',
    borderRadius: 12,
    padding: 12,
    marginBottom: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  inlineErrorText: {
    flex: 1,
    color: '#92400E',
    fontSize: 11,
  },
  retryText: {
    color: '#92400E',
    fontSize: 11,
    fontWeight: '800',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    paddingVertical: 14,
  },
  pageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E5F1EF',
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderRadius: 11,
  },
  disabledButton: {
    opacity: 0.35,
  },
  pageButtonText: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '700',
  },
  pageIndicator: {
    color: '#647775',
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 30,
    paddingBottom: 12,
  },
  footerTitle: {
    color: '#172B35',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 9,
  },
  footerText: {
    color: '#81918F',
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },
});
