import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { getCurrentUser, type AuthProfile } from '../services/auth-api';
import { getFavoriteHotelIds, saveFavoriteHotelIds } from '../services/favorites-storage';
import HotelCard from '../components/cards/HotelCard';
import BottomTabBar from '../components/navigation/BottomTabBar';
import { colors, radius, spacing, fontSize, fontWeight } from '../theme';
import { useAppLanguage } from '../hooks/useAppLanguage';

const CATEGORIES = ['All', 'Luxury', 'Resort', 'Business', 'Budget'];

function getHotelCategory(hotel: Hotel): string {
  const text = `${hotel.name} ${hotel.description ?? ""}`.toLowerCase();
  const matches = (...keywords: string[]) => keywords.some((keyword) => text.includes(keyword));

  if (matches("luxury", "premium", "ቅንጦት")) return "Luxury";
  if (matches("resort", "lake", "ሪዞርት", "ሐይቅ")) return "Resort";
  if (matches("business", "conference", "meeting", "ንግድ", "ስብሰባ")) return "Business";

  return "Budget";
}
export default function ExploreScreen() {
  const router = useRouter();
  const { t } = useAppLanguage();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentProfile) => {
        if (active) setProfile(currentProfile);
      })
      .catch(() => {
        if (active) setProfile(null);
      });

    return () => {
      active = false;
    };
  }, []);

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

  const loadHotels = useCallback(async (isActive: () => boolean = () => true) => {
    try {
      setLoading(true);
      setError('');

      const response = await getHotels(1, 50);
      if (isActive()) setHotels(response.items ?? []);
    } catch (err) {
      if (isActive()) {
        setError(err instanceof Error ? err.message : t('common.explore.loadError'));
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    void loadHotels(() => active);
    return () => {
      active = false;
    };
  }, [loadHotels]);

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
      current.includes(hotelId) ? current.filter((id) => id !== hotelId) : [...current, hotelId],
    );
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('All');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>H</Text>
          </View>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{t('common.explore.eyebrow')}</Text>
            <Text style={styles.heading}>{t('common.explore.title')}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.explore.openAccount')}
            onPress={() => router.push('/account')}
            style={({ pressed }) => [styles.profileButton, pressed && styles.pressed]}
          >
            <Text style={styles.profileInitial}>{profile?.fullName?.trim().charAt(0).toUpperCase() || 'G'}</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>{t('common.explore.heroEyebrow')}</Text>
          <Text style={styles.heroTitle}>{t('common.explore.heroTitle')}</Text>
          <Text style={styles.heroDescription}>
            {t('common.explore.heroDescription')}
          </Text>
          <View style={styles.heroDecoration}>
            <Text style={styles.heroDecorationText}>✦</Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder={t('common.explore.searchPlaceholder')}
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            accessibilityLabel={t('common.explore.searchAccessibility')}
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch('')}
              accessibilityRole="button"
              accessibilityLabel={t('common.explore.clearSearch')}
              hitSlop={8}
            >
              <Text style={styles.clearSearch}>×</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{t('common.explore.destinations')}</Text>
            <Text style={styles.sectionSubtitle}>{t('common.explore.destinationSubtitle')}</Text>
          </View>

          <Text style={styles.resultCount}>
            {loading ? '...' : `${filteredHotels.length} ${t('common.explore.stays')}`}
          </Text>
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
                key={t(`common.explore.categories.${category.toLowerCase()}`)}
                onPress={() => setSelectedCategory(category)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.categoryButton,
                  selected && styles.categoryButtonSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.categoryText, selected && styles.categoryTextSelected]}>
                  {t(`common.explore.categories.${category.toLowerCase()}`)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>{t('common.explore.handpicked')}</Text>
          <Text style={styles.listSubtitle}>{t('common.explore.available')}</Text>
        </View>

        {loading ? (
          <View style={styles.stateContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateText}>{t('common.explore.loading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateIcon}>!</Text>
            <Text style={styles.emptyTitle}>{t('common.explore.loadError')}</Text>
            <Text style={styles.stateText}>{error}</Text>

            <Pressable style={styles.primaryButton} onPress={() => void loadHotels()}>
              <Text style={styles.primaryButtonText}>{t('common.explore.tryAgain')}</Text>
            </Pressable>
          </View>
        ) : filteredHotels.length > 0 ? (
          <View style={styles.hotelList}>
            {filteredHotels.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                isFavorite={favoriteIds.includes(hotel.id)}
                onPress={() =>
                  router.push({
                    pathname: '/hotels/[slug]',
                    params: { slug: hotel.slug },
                  })
                }
                onToggleFavorite={() => toggleFavorite(hotel.id)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.stateIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>{t('common.explore.noResults')}</Text>
            <Text style={styles.stateText}>{t('common.explore.noResultsDescription')}</Text>

            <Pressable style={styles.primaryButton} onPress={clearFilters}>
              <Text style={styles.primaryButtonText}>{t('common.explore.clearFilters')}</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.footerMark}>
            <Text style={styles.footerMarkText}>H</Text>
          </View>
          <Text style={styles.footerTitle}>Hotel Booking Platform</Text>
          <Text style={styles.footerText}>{t('common.explore.footer')}</Text>
          <Text style={styles.footerCopyright}>© 2026 Hotel Booking Platform</Text>
        </View>
      </ScrollView>
      <BottomTabBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    color: colors.textInverse,
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: colors.secondary,
    fontSize: 9,
    letterSpacing: 1.2,
    fontWeight: fontWeight.bold,
  },
  heading: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    marginTop: 2,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    color: colors.primary,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    overflow: 'hidden',
    minHeight: 180,
    justifyContent: 'center',
  },
  heroEyebrow: {
    color: '#D9C28D',
    fontSize: 10,
    letterSpacing: 1.1,
    fontWeight: fontWeight.bold,
  },
  heroTitle: {
    color: colors.textInverse,
    fontSize: fontSize.xxxl,
    fontWeight: fontWeight.bold,
    lineHeight: 36,
    marginTop: spacing.sm,
    maxWidth: 290,
  },
  heroDescription: {
    color: '#E0EBE5',
    fontSize: fontSize.sm,
    marginTop: spacing.sm,
    maxWidth: 270,
    lineHeight: 21,
  },
  heroDecoration: {
    position: 'absolute',
    right: -14,
    bottom: -42,
    width: 150,
    height: 150,
    borderRadius: 100,
    borderWidth: 22,
    borderColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroDecorationText: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 65,
  },
  searchContainer: {
    minHeight: 58,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  searchIcon: {
    color: colors.primary,
    fontSize: 27,
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: fontSize.sm,
    paddingVertical: spacing.md,
  },
  clearSearch: {
    color: colors.textSecondary,
    fontSize: 24,
    paddingHorizontal: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    marginTop: 3,
  },
  resultCount: {
    color: colors.primary,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  categoryList: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingRight: spacing.lg,
  },
  categoryButton: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
  },
  categoryTextSelected: {
    color: colors.textInverse,
    fontWeight: fontWeight.semibold,
  },
  listHeader: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  listTitle: {
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  listSubtitle: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  hotelList: {
    width: '100%',
  },
  stateContainer: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  stateCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  stateIcon: {
    color: colors.primary,
    fontSize: 38,
    fontWeight: fontWeight.bold,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    textAlign: 'center',
    lineHeight: 21,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  primaryButtonText: {
    color: colors.textInverse,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  footer: {
    marginTop: spacing.xxxl,
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  footerMark: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  footerMarkText: {
    color: colors.textInverse,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  footerTitle: {
    color: colors.text,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    marginTop: spacing.xs,
  },
  footerCopyright: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
    marginTop: spacing.lg,
  },
  pressed: {
    opacity: 0.8,
  },
});
