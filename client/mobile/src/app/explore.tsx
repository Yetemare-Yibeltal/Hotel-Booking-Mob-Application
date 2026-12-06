import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

const COLORS = {
  background: '#F8FAFC',
  white: '#FFFFFF',
  primary: '#174B3A',
  primaryLight: '#E8F2ED',
  text: '#17211D',
  muted: '#84918A',
  border: '#E8EDE9',
  gold: '#E5A93D',
};

type Hotel = {
  id: string;
  name: string;
  location: string;
  price: number;
  rating: string;
  category: string;
  image: string;
};

const CATEGORIES = ['All', 'Luxury', 'Resort', 'Business', 'Budget'];

const HOTELS: Hotel[] = [
  {
    id: '1',
    name: 'The Grand Palace',
    location: 'Addis Ababa, Ethiopia',
    price: 180,
    rating: '4.9',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900',
  },
  {
    id: '2',
    name: 'Mountain View Resort',
    location: 'Bahir Dar, Ethiopia',
    price: 120,
    rating: '4.8',
    category: 'Resort',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=900',
  },
  {
    id: '3',
    name: 'City Business Hotel',
    location: 'Addis Ababa, Ethiopia',
    price: 95,
    rating: '4.7',
    category: 'Business',
    image: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=900',
  },
  {
    id: '4',
    name: 'Green Garden Stay',
    location: 'Gondar, Ethiopia',
    price: 55,
    rating: '4.6',
    category: 'Budget',
    image: 'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=900',
  },
];

export default function ExploreScreen() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [favorites, setFavorites] = useState<string[]>([]);

  const filteredHotels = useMemo(() => {
    const query = search.trim().toLowerCase();

    return HOTELS.filter((hotel) => {
      const matchesSearch =
        hotel.name.toLowerCase().includes(query) || hotel.location.toLowerCase().includes(query);

      const matchesCategory = selectedCategory === 'All' || hotel.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  const toggleFavorite = (hotelId: string) => {
    setFavorites((current) =>
      current.includes(hotelId) ? current.filter((id) => id !== hotelId) : [...current, hotelId],
    );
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
            <Text style={styles.eyebrow}>GRACE HOTEL</Text>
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

        {filteredHotels.length > 0 ? (
          <View style={styles.hotelList}>
            {filteredHotels.map((hotel) => {
              const isFavorite = favorites.includes(hotel.id);

              return (
                <View key={hotel.id} style={styles.hotelCard}>
                  <View style={styles.imageContainer}>
                    <Image source={{ uri: hotel.image }} style={styles.hotelImage} />

                    <Pressable
                      onPress={() => toggleFavorite(hotel.id)}
                      style={styles.favoriteButton}
                      accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <Text style={[styles.favoriteIcon, isFavorite && styles.favoriteActive]}>
                        {isFavorite ? '♥' : '♡'}
                      </Text>
                    </Pressable>

                    <View style={styles.ratingBadge}>
                      <Text style={styles.ratingText}>★ {hotel.rating}</Text>
                    </View>
                  </View>

                  <View style={styles.hotelInfo}>
                    <View style={styles.hotelTitleRow}>
                      <Text style={styles.hotelName}>{hotel.name}</Text>
                      <Text style={styles.hotelCategory}>{hotel.category}</Text>
                    </View>

                    <Text style={styles.hotelLocation}>📍 {hotel.location}</Text>

                    <View style={styles.hotelFooter}>
                      <Text style={styles.price}>
                        ${hotel.price}
                        <Text style={styles.priceUnit}> / night</Text>
                      </Text>

                      <Pressable
                        style={styles.viewButton}
                        onPress={() => {
                          // Hotel details navigation will be connected
                          // when the hotel details route is implemented.
                        }}
                      >
                        <Text style={styles.viewButtonText}>View hotel</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>⌕</Text>
            <Text style={styles.emptyTitle}>No hotels found</Text>
            <Text style={styles.emptyDescription}>
              Try another search or select a different category.
            </Text>

            <Pressable
              style={styles.resetButton}
              onPress={() => {
                setSearch('');
                setSelectedCategory('All');
              }}
            >
              <Text style={styles.resetButtonText}>Clear filters</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerTitle}>Grace Hotel</Text>
          <Text style={styles.footerText}>Discover places. Create memories.</Text>
          <Text style={styles.footerCopyright}>© 2026 Grace Hotel Platform</Text>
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
  ratingBadge: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: COLORS.white,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ratingText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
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
  },
  price: {
    color: COLORS.primary,
    fontSize: 19,
    fontWeight: '800',
  },
  priceUnit: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '400',
  },
  viewButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  viewButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 55,
    paddingHorizontal: 20,
    backgroundColor: COLORS.white,
    borderRadius: 18,
  },
  emptyIcon: {
    fontSize: 42,
    color: COLORS.muted,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  resetButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 11,
    marginTop: 18,
  },
  resetButtonText: {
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
