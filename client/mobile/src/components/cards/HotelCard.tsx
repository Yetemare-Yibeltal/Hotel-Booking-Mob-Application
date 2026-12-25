import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import { colors, radius, spacing, fontSize, fontWeight } from '../../theme';
import type { Hotel } from '../../services/hotel-api';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1000';

interface HotelCardProps {
  hotel: Hotel;
  isFavorite?: boolean;
  onPress: () => void;
  onToggleFavorite?: () => void;
  imageUri?: string | null;
}

function formatPrice(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'ETB',
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${currency || 'ETB'} ${(amountMinor / 100).toFixed(2)}`;
  }
}

export function HotelCard({
  hotel,
  isFavorite = false,
  onPress,
  onToggleFavorite,
  imageUri,
}: HotelCardProps) {
  const location = [hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ');

  const price =
    hotel.priceFromMinor != null
      ? formatPrice(hotel.priceFromMinor, hotel.currency || 'ETB')
      : null;

  const handleFavoritePress = (event: GestureResponderEvent) => {
    event.stopPropagation();
    onToggleFavorite?.();
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${hotel.name} hotel details`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageUri || FALLBACK_IMAGE }}
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.imageOverlay} />

        <View style={styles.imageLabel}>
          <Text style={styles.imageLabelText}>DISCOVER YOUR STAY</Text>
        </View>

        {onToggleFavorite ? (
          <Pressable
            onPress={handleFavoritePress}
            accessibilityRole="button"
            accessibilityLabel={
              isFavorite ? `Remove ${hotel.name} from favorites` : `Add ${hotel.name} to favorites`
            }
            accessibilityState={{ selected: isFavorite }}
            hitSlop={8}
            style={({ pressed }) => [styles.favoriteButton, pressed && styles.favoritePressed]}
          >
            <Text style={[styles.favoriteIcon, isFavorite && styles.favoriteActive]}>
              {isFavorite ? '♥' : '♡'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.details}>
        <View style={styles.titleRow}>
          <Text style={styles.hotelName} numberOfLines={1}>
            {hotel.name}
          </Text>

          <View style={styles.arrowContainer}>
            <Text style={styles.arrow}>↗</Text>
          </View>
        </View>

        {location ? (
          <Text style={styles.location} numberOfLines={1}>
            <Text style={styles.locationIcon}>⌖ </Text>
            {location}
          </Text>
        ) : null}

        {hotel.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {hotel.description}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>STARTING FROM</Text>
            {price ? (
              <Text style={styles.price}>
                {price}
                <Text style={styles.priceUnit}> / night</Text>
              </Text>
            ) : (
              <Text style={styles.priceUnavailable}>Price on request</Text>
            )}
          </View>

          <View style={styles.roomTypes}>
            <Text style={styles.roomCount}>
              {hotel.roomTypeCount ?? hotel.roomTypes?.length ?? 0}
            </Text>
            <Text style={styles.roomLabel}>Room types</Text>
          </View>
        </View>

        <View style={styles.action}>
          <Text style={styles.actionText}>Explore this hotel</Text>
          <Text style={styles.actionArrow}>→</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  imageContainer: {
    height: 205,
    backgroundColor: colors.surfaceSecondary,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 30, 22, 0.12)',
  },
  imageLabel: {
    position: 'absolute',
    left: spacing.md,
    bottom: spacing.md,
    backgroundColor: 'rgba(18, 53, 39, 0.88)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  imageLabelText: {
    color: colors.textInverse,
    fontSize: 10,
    fontWeight: fontWeight.bold,
    letterSpacing: 1,
  },
  favoriteButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  favoritePressed: {
    transform: [{ scale: 0.88 }],
  },
  favoriteIcon: {
    fontSize: 25,
    color: colors.textSecondary,
  },
  favoriteActive: {
    color: colors.danger,
  },
  details: {
    padding: spacing.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  hotelName: {
    flex: 1,
    color: colors.text,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
  },
  arrowContainer: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: fontWeight.bold,
  },
  location: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  locationIcon: {
    color: colors.secondary,
    fontWeight: fontWeight.bold,
  },
  description: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
    lineHeight: 21,
    marginTop: spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  priceContainer: {
    flex: 1,
  },
  priceLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: fontWeight.bold,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  price: {
    color: colors.primary,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  priceUnit: {
    color: colors.textSecondary,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.regular,
  },
  priceUnavailable: {
    color: colors.textSecondary,
    fontSize: fontSize.sm,
  },
  roomTypes: {
    alignItems: 'flex-end',
  },
  roomCount: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
  },
  roomLabel: {
    color: colors.textMuted,
    fontSize: fontSize.xs,
  },
  action: {
    marginTop: spacing.lg,
    minHeight: 46,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  actionText: {
    color: colors.textInverse,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
  },
  actionArrow: {
    color: colors.textInverse,
    fontSize: fontSize.lg,
  },
});

export default HotelCard;
