import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

export interface HotelFilters {
  minPrice: number;
  maxPrice: number;
  minRating: number;
  sortBy: 'recommended' | 'price_low' | 'price_high' | 'rating';
  amenities: string[];
}

interface FilterBottomSheetProps {
  visible: boolean;
  filters: HotelFilters;
  onApply: (filters: HotelFilters) => void;
  onClose: () => void;
  onReset?: () => void;
  style?: ViewStyle;
}

const AMENITIES = [
  'Free Wi-Fi',
  'Swimming pool',
  'Restaurant',
  'Parking',
  'Air conditioning',
  'Room service',
  'Fitness center',
  'Airport shuttle',
];

const SORT_OPTIONS: {
  label: string;
  value: HotelFilters['sortBy'];
}[] = [
  { label: 'Recommended', value: 'recommended' },
  { label: 'Price: low to high', value: 'price_low' },
  { label: 'Price: high to low', value: 'price_high' },
  { label: 'Highest rated', value: 'rating' },
];

const DEFAULT_FILTERS: HotelFilters = {
  minPrice: 0,
  maxPrice: 10000,
  minRating: 0,
  sortBy: 'recommended',
  amenities: [],
};

export default function FilterBottomSheet({
  visible,
  filters,
  onApply,
  onClose,
  onReset,
}: FilterBottomSheetProps) {
  const [draft, setDraft] = useState<HotelFilters>(filters);

  useEffect(() => {
    if (visible) {
      setDraft({
        ...filters,
        amenities: [...filters.amenities],
      });
    }
  }, [visible, filters]);

  const toggleAmenity = (amenity: string) => {
    setDraft((current) => ({
      ...current,
      amenities: current.amenities.includes(amenity)
        ? current.amenities.filter((item) => item !== amenity)
        : [...current.amenities, amenity],
    }));
  };

  const resetFilters = () => {
    setDraft({ ...DEFAULT_FILTERS, amenities: [] });
    onReset?.();
  };

  const applyFilters = () => {
    onApply(draft);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          style={styles.backdrop}
          onPress={onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Filters</Text>
              <Text style={styles.subtitle}>Find your ideal hotel</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <Text style={styles.sectionTitle}>Price per night (ETB)</Text>

            <View style={styles.priceRow}>
              <View style={styles.priceBox}>
                <Text style={styles.priceLabel}>Minimum</Text>
                <Text style={styles.priceValue}>{draft.minPrice.toLocaleString('en-ET')}</Text>
              </View>
              <Text style={styles.priceSeparator}>—</Text>
              <View style={styles.priceBox}>
                <Text style={styles.priceLabel}>Maximum</Text>
                <Text style={styles.priceValue}>{draft.maxPrice.toLocaleString('en-ET')}</Text>
              </View>
            </View>

            <View style={styles.rangeButtons}>
              {[
                { label: 'Under 1,000', min: 0, max: 1000 },
                { label: '1,000–3,000', min: 1000, max: 3000 },
                { label: '3,000–5,000', min: 3000, max: 5000 },
                { label: '5,000+', min: 5000, max: 10000 },
              ].map((range) => {
                const selected = draft.minPrice === range.min && draft.maxPrice === range.max;

                return (
                  <Pressable
                    key={range.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() =>
                      setDraft((current) => ({
                        ...current,
                        minPrice: range.min,
                        maxPrice: range.max,
                      }))
                    }
                    style={[styles.rangeChip, selected && styles.selectedChip]}
                  >
                    <Text style={[styles.chipText, selected && styles.selectedChipText]}>
                      {range.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Minimum rating</Text>

            <View style={styles.ratingRow}>
              {[0, 3, 4, 4.5].map((rating) => (
                <Pressable
                  key={rating}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: draft.minRating === rating,
                  }}
                  onPress={() =>
                    setDraft((current) => ({
                      ...current,
                      minRating: rating,
                    }))
                  }
                  style={[styles.ratingChip, draft.minRating === rating && styles.selectedChip]}
                >
                  <Text
                    style={[styles.chipText, draft.minRating === rating && styles.selectedChipText]}
                  >
                    {rating === 0 ? 'Any' : `${rating}+ ★`}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Amenities</Text>

            {AMENITIES.map((amenity) => {
              const selected = draft.amenities.includes(amenity);

              return (
                <Pressable
                  key={amenity}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  onPress={() => toggleAmenity(amenity)}
                  style={styles.amenityRow}
                >
                  <Text style={styles.amenityText}>{amenity}</Text>
                  <Switch
                    value={selected}
                    onValueChange={() => toggleAmenity(amenity)}
                    trackColor={{
                      false: '#DCE4DE',
                      true: '#A8C9B5',
                    }}
                    thumbColor={selected ? '#174B3A' : '#FFFFFF'}
                  />
                </Pressable>
              );
            })}

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>Sort by</Text>

            {SORT_OPTIONS.map((option) => {
              const selected = draft.sortBy === option.value;

              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() =>
                    setDraft((current) => ({
                      ...current,
                      sortBy: option.value,
                    }))
                  }
                  style={styles.sortRow}
                >
                  <Text style={styles.sortLabel}>{option.label}</Text>
                  <View style={styles.radioOuter}>
                    {selected ? <View style={styles.radioInner} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable accessibilityRole="button" onPress={resetFilters} style={styles.resetButton}>
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>

            <Pressable accessibilityRole="button" onPress={applyFilters} style={styles.applyButton}>
              <Text style={styles.applyText}>Apply filters</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 27, 21, 0.5)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    width: '100%',
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 25,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#DCE4DE',
    alignSelf: 'center',
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  title: {
    color: '#17211D',
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    color: '#84918A',
    fontSize: 12,
    marginTop: 4,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#174B3A',
    fontSize: 23,
    lineHeight: 26,
  },
  content: {
    paddingBottom: 20,
  },
  sectionTitle: {
    color: '#17211D',
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 13,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceBox: {
    flex: 1,
    backgroundColor: '#F6F8F6',
    borderRadius: 12,
    padding: 12,
  },
  priceLabel: {
    color: '#84918A',
    fontSize: 10,
    fontWeight: '700',
  },
  priceValue: {
    color: '#174B3A',
    fontSize: 15,
    fontWeight: '900',
    marginTop: 5,
  },
  priceSeparator: {
    color: '#84918A',
  },
  rangeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 13,
  },
  rangeChip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#E6EBE7',
  },
  selectedChip: {
    backgroundColor: '#E8F2ED',
    borderColor: '#174B3A',
  },
  chipText: {
    color: '#526159',
    fontSize: 11,
    fontWeight: '700',
  },
  selectedChipText: {
    color: '#174B3A',
  },
  divider: {
    height: 1,
    backgroundColor: '#EEF1EE',
    marginVertical: 20,
  },
  ratingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  ratingChip: {
    borderWidth: 1,
    borderColor: '#E6EBE7',
    borderRadius: 11,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  amenityRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amenityText: {
    color: '#39483F',
    fontSize: 13,
    fontWeight: '600',
  },
  sortRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sortLabel: {
    color: '#39483F',
    fontSize: 13,
    fontWeight: '600',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#AAB8AE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#174B3A',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEF1EE',
  },
  resetButton: {
    minWidth: 95,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCE4DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    color: '#174B3A',
    fontSize: 13,
    fontWeight: '800',
  },
  applyButton: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#174B3A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
});
