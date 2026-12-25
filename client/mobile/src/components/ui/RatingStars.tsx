import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  size?: 'small' | 'medium' | 'large';
  showValue?: boolean;
  showReviewCount?: boolean;
  color?: string;
  style?: ViewStyle;
}

const STAR_SIZES = {
  small: 13,
  medium: 17,
  large: 22,
};

export default function RatingStars({
  rating,
  reviewCount,
  size = 'medium',
  showValue = true,
  showReviewCount = false,
  color = '#D6A64F',
  style,
}: RatingStarsProps) {
  const safeRating = Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0;

  const roundedRating = Math.round(safeRating * 2) / 2;

  const getStar = (index: number) => {
    const difference = roundedRating - index;

    if (difference >= 1) return '★';
    if (difference >= 0.5) return '◐';
    return '☆';
  };

  return (
    <View
      accessible
      accessibilityLabel={`Rated ${safeRating.toFixed(1)} out of 5${
        showReviewCount && reviewCount !== undefined ? `, ${reviewCount} reviews` : ''
      }`}
      style={[styles.container, style]}
    >
      <View style={styles.stars}>
        {Array.from({ length: 5 }, (_, index) => (
          <Text
            key={index}
            style={{
              color,
              fontSize: STAR_SIZES[size],
              lineHeight: STAR_SIZES[size] + 4,
            }}
          >
            {getStar(index)}
          </Text>
        ))}
      </View>

      {showValue ? (
        <Text style={[styles.value, { fontSize: STAR_SIZES[size] - 1 }]}>
          {safeRating.toFixed(1)}
        </Text>
      ) : null}

      {showReviewCount && reviewCount !== undefined ? (
        <Text style={styles.reviewCount}>({Math.max(0, reviewCount).toLocaleString('en-ET')})</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
  value: {
    color: '#26352D',
    fontWeight: '800',
  },
  reviewCount: {
    color: '#84918A',
    fontSize: 11,
    fontWeight: '500',
  },
});
