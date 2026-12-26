import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useMemo, useState } from 'react';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { useHotels } from '../../src/features/hotels/hotels.hooks';
import type { HotelSummary } from '../../src/types/hotel.types';

const COLORS = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  primary: '#174B3A',
  primaryLight: '#E8F2ED',
  text: '#172B25',
  muted: '#718078',
  border: '#E5EBE7',
  accent: '#D49A48',
  danger: '#B94B45',
};

function hasCoordinates(hotel: HotelSummary) {
  return (
    typeof hotel.latitude === 'number' &&
    Number.isFinite(hotel.latitude) &&
    typeof hotel.longitude === 'number' &&
    Number.isFinite(hotel.longitude) &&
    hotel.latitude >= -90 &&
    hotel.latitude <= 90 &&
    hotel.longitude >= -180 &&
    hotel.longitude <= 180
  );
}

export default function HotelMapScreen() {
  const router = useRouter();
  const { language, isLanguageReady } = useAppLanguage();
  const isAmharic = language === 'am';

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
    nextPage,
    previousPage,
  } = useHotels({
    language,
    limit: 20,
    sort: 'name',
  });

  const [searchText, setSearchText] = useState('');

  const labels = {
    title: isAmharic ? 'የሆቴሎች ካርታ' : 'Hotel locations',
    subtitle: isAmharic
      ? 'ሆቴሎችን ያግኙና ትክክለኛ ቦታቸውን ይመልከቱ።'
      : 'Discover hotels and explore their real-world locations.',
    search: isAmharic ? 'በሆቴል ወይም ከተማ ይፈልጉ' : 'Search hotels or cities',
    allHotels: isAmharic ? 'ሁሉም ሆቴሎች' : 'All hotels',
    located: isAmharic ? 'አድራሻ ያላቸው' : 'With coordinates',
    unavailable: isAmharic ? 'አካባቢ ያልተመዘገበ' : 'Location unavailable',
    openMaps: isAmharic ? 'በካርታ ላይ ክፈት' : 'Open in Maps',
    details: isAmharic ? 'ዝርዝር ይመልከቱ' : 'View details',
    rooms: isAmharic ? 'የክፍል አይነቶች' : 'Room types',
    coordinates: isAmharic ? 'የቦታ መጋጠሚያ' : 'Coordinates',
    noResults: isAmharic ? 'ምንም ሆቴል አልተገኘም' : 'No hotels found',
    noResultsDescription: isAmharic
      ? 'የፍለጋ ቃልዎን ይቀይሩና እንደገና ይሞክሩ።'
      : 'Try another hotel name or city.',
    noHotels: isAmharic ? 'ገና ሆቴሎች የሉም' : 'No hotels available yet',
    noHotelsDescription: isAmharic
      ? 'ሆቴሎች ሲጨመሩ እዚህ ይታያሉ።'
      : 'Hotels will appear here when they are added.',
    retry: isAmharic ? 'እንደገና ይሞክሩ' : 'Try again',
    page: isAmharic ? 'ገጽ' : 'Page',
    of: isAmharic ? 'ከ' : 'of',
    mapNotice: isAmharic
      ? 'የሆቴል ቦታዎች በተመዘገቡ የGPS መጋጠሚያዎች ላይ የተመሰረቱ ናቸው።'
      : 'Hotel locations use the GPS coordinates provided by each hotel.',
    locationNotice: isAmharic
      ? 'አንዳንድ ሆቴሎች የGPS መጋጠሚያ ላይኖራቸው ይችላል።'
      : 'Some hotels may not have GPS coordinates registered yet.',
    openError: isAmharic ? 'የካርታ አገልግሎቱን መክፈት አልተቻለም።' : 'Unable to open the map service.',
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void search(searchText.trim());
    }, 350);

    return () => clearTimeout(timeout);
  }, [searchText, search]);

  const locatedHotels = useMemo(() => hotels.filter(hasCoordinates), [hotels]);

  const hotelsWithoutCoordinates = hotels.length - locatedHotels.length;

  const openHotelMap = async (hotel: HotelSummary) => {
    if (!hasCoordinates(hotel)) {
      Alert.alert(labels.unavailable, labels.locationNotice);
      return;
    }

    const query = `${hotel.latitude},${hotel.longitude}`;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(labels.openError);
    }
  };

  const openHotelDetails = (hotel: HotelSummary) => {
    router.push({
      pathname: '/hotels/[slug]',
      params: { slug: hotel.slug },
    });
  };

  const renderHotel = (hotel: HotelSummary, index: number) => {
    const located = hasCoordinates(hotel);

    return (
      <View key={hotel.id} style={styles.hotelCard}>
        <View style={styles.cardTop}>
          <View style={styles.marker}>
            <Ionicons name="location" size={23} color={COLORS.primary} />
            <Text style={styles.markerNumber}>{index + 1}</Text>
          </View>

          <View style={styles.hotelInfo}>
            <Text style={styles.hotelName}>{hotel.name}</Text>

            <View style={styles.locationLine}>
              <Ionicons name="navigate-outline" size={14} color={COLORS.muted} />
              <Text style={styles.locationText}>
                {[hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ')}
              </Text>
            </View>
          </View>

          <View
            style={[styles.statusDot, { backgroundColor: located ? '#2F9B6D' : COLORS.accent }]}
          />
        </View>

        {hotel.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {hotel.description}
          </Text>
        ) : null}

        <View style={styles.metadataRow}>
          <View style={styles.metadataItem}>
            <Ionicons name="bed-outline" size={15} color={COLORS.muted} />
            <Text style={styles.metadataText}>
              {hotel.roomTypeCount} {labels.rooms}
            </Text>
          </View>

          {located ? (
            <View style={styles.metadataItem}>
              <Ionicons name="checkmark-circle-outline" size={15} color="#2F9B6D" />
              <Text style={styles.metadataText}>
                {hotel.latitude?.toFixed(4)}, {hotel.longitude?.toFixed(4)}
              </Text>
            </View>
          ) : (
            <View style={styles.metadataItem}>
              <Ionicons name="alert-circle-outline" size={15} color={COLORS.accent} />
              <Text style={styles.metadataText}>{labels.unavailable}</Text>
            </View>
          )}
        </View>

        <View style={styles.cardActions}>
          <Pressable
            style={[styles.mapButton, !located && styles.disabledButton]}
            disabled={!located}
            onPress={() => void openHotelMap(hotel)}
          >
            <Ionicons name="map-outline" size={17} color={located ? '#FFFFFF' : COLORS.muted} />
            <Text style={[styles.mapButtonText, !located && styles.disabledButtonText]}>
              {labels.openMaps}
            </Text>
          </Pressable>

          <Pressable style={styles.detailsButton} onPress={() => openHotelDetails(hotel)}>
            <Text style={styles.detailsButtonText}>{labels.details}</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
          </Pressable>
        </View>
      </View>
    );
  };

  if (!isLanguageReady && loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="map" size={25} color={COLORS.primary} />
          </View>

          <View style={styles.headerText}>
            <Text style={styles.title}>{labels.title}</Text>
            <Text style={styles.subtitle}>{labels.subtitle}</Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={21} color={COLORS.muted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder={labels.search}
            placeholderTextColor="#9AA69F"
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel={labels.search}
          />
          {searchText.length > 0 && (
            <Pressable onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.muted} />
            </Pressable>
          )}
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons name="earth-outline" size={27} color="#FFFFFF" />
          </View>

          <View style={styles.summaryContent}>
            <Text style={styles.summaryTitle}>{labels.allHotels}</Text>
            <Text style={styles.summarySubtitle}>
              {total} {isAmharic ? 'ሆቴሎች' : 'hotels'}
            </Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryMetric}>
            <Text style={styles.summaryNumber}>{locatedHotels.length}</Text>
            <Text style={styles.summaryMetricLabel}>{labels.located}</Text>
          </View>
        </View>

        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={19} color={COLORS.primary} />
          <Text style={styles.noticeText}>{labels.mapNotice}</Text>
        </View>

        {hotelsWithoutCoordinates > 0 && (
          <View style={styles.warningNotice}>
            <Ionicons name="alert-circle-outline" size={18} color="#986A25" />
            <Text style={styles.warningText}>
              {hotelsWithoutCoordinates} {labels.unavailable.toLowerCase()}
            </Text>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{labels.allHotels}</Text>
            <Text style={styles.sectionSubtitle}>
              {hotels.length} {isAmharic ? 'ውጤቶች' : 'results'}
            </Text>
          </View>

          <Ionicons name="location-outline" size={22} color={COLORS.primary} />
        </View>

        {loading && hotels.length === 0 ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateText}>
              {isAmharic ? 'ሆቴሎችን በመፈለግ ላይ...' : 'Finding hotels...'}
            </Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Ionicons name="cloud-offline-outline" size={38} color={COLORS.danger} />
            <Text style={styles.emptyTitle}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => void refresh()}>
              <Text style={styles.retryText}>{labels.retry}</Text>
            </Pressable>
          </View>
        ) : hotels.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="location-outline" size={42} color={COLORS.muted} />
            <Text style={styles.emptyTitle}>{searchText ? labels.noResults : labels.noHotels}</Text>
            <Text style={styles.emptyDescription}>
              {searchText ? labels.noResultsDescription : labels.noHotelsDescription}
            </Text>
          </View>
        ) : (
          <>
            {hotels.map(renderHotel)}

            {totalPages > 1 && (
              <View style={styles.pagination}>
                <Pressable
                  style={[styles.pageButton, page <= 1 && styles.pageButtonDisabled]}
                  disabled={page <= 1 || loading}
                  onPress={() => void previousPage()}
                >
                  <Ionicons
                    name="chevron-back"
                    size={18}
                    color={page <= 1 ? COLORS.muted : COLORS.primary}
                  />
                </Pressable>

                <Text style={styles.pageText}>
                  {labels.page} {page} {labels.of} {totalPages}
                </Text>

                <Pressable
                  style={[styles.pageButton, page >= totalPages && styles.pageButtonDisabled]}
                  disabled={page >= totalPages || loading}
                  onPress={() => void nextPage()}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={page >= totalPages ? COLORS.muted : COLORS.primary}
                  />
                </Pressable>
              </View>
            )}
          </>
        )}

        <View style={styles.footerNotice}>
          <Ionicons name="shield-checkmark-outline" size={19} color={COLORS.primary} />
          <Text style={styles.footerText}>{labels.locationNotice}</Text>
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
    paddingTop: 16,
    paddingBottom: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
  },
  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
    lineHeight: 19,
  },
  searchContainer: {
    height: 54,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    marginLeft: 10,
    paddingVertical: 10,
  },
  summaryCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  summaryIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryContent: {
    flex: 1,
    marginLeft: 12,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  summarySubtitle: {
    color: '#D3E5DC',
    fontSize: 12,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 39,
    backgroundColor: 'rgba(255,255,255,0.24)',
    marginHorizontal: 14,
  },
  summaryMetric: {
    alignItems: 'center',
    maxWidth: 92,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  summaryMetricLabel: {
    fontSize: 10,
    color: '#D3E5DC',
    marginTop: 3,
    textAlign: 'center',
  },
  notice: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 13,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  noticeText: {
    flex: 1,
    color: COLORS.primary,
    fontSize: 12,
    lineHeight: 18,
    marginLeft: 9,
  },
  warningNotice: {
    backgroundColor: '#FFF5E5',
    borderRadius: 12,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  warningText: {
    flex: 1,
    color: '#986A25',
    fontSize: 12,
    marginLeft: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
    marginBottom: 14,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 3,
  },
  hotelCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 13,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  marker: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerNumber: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primary,
    position: 'absolute',
    bottom: 1,
    right: 3,
    backgroundColor: COLORS.primaryLight,
  },
  hotelInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  hotelName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
  },
  locationLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  locationText: {
    color: COLORS.muted,
    fontSize: 11,
    marginLeft: 5,
    flex: 1,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  description: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 13,
  },
  metadataRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
  },
  metadataItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metadataText: {
    color: COLORS.muted,
    fontSize: 10,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  mapButton: {
    flex: 1,
    minHeight: 43,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 9,
  },
  mapButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  disabledButton: {
    backgroundColor: '#EDF0EE',
  },
  disabledButtonText: {
    color: COLORS.muted,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 43,
    paddingHorizontal: 10,
  },
  detailsButtonText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    marginVertical: 17,
  },
  pageButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageButtonDisabled: {
    opacity: 0.45,
  },
  pageText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  centerState: {
    paddingVertical: 55,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 12,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 13,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 7,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 17,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  footerNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EAF0EC',
    padding: 14,
    borderRadius: 14,
    marginTop: 14,
  },
  footerText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginLeft: 9,
  },
});
