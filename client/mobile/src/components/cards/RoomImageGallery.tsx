import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { RoomTypeImage } from '../../features/availability/availability.api';

interface Props {
  images?: RoomTypeImage[];
  roomName?: string;
}

export default function RoomImageGallery({ images = [], roomName = 'Room' }: Props) {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);

  const sortedImages = [...images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  const activeImage = sortedImages[activeIndex];
  const imageHeight = Math.min(Math.max(width * 0.58, 190), 340);

  const showPrevious = () => {
    setActiveIndex((current) => (current === 0 ? sortedImages.length - 1 : current - 1));
  };

  const showNext = () => {
    setActiveIndex((current) => (current === sortedImages.length - 1 ? 0 : current + 1));
  };

  if (sortedImages.length === 0) {
    return (
      <View style={[styles.placeholder, { height: imageHeight }]}>
        <Text style={styles.placeholderIcon}>⌂</Text>
        <Text style={styles.placeholderTitle}>Room photos coming soon</Text>
        <Text style={styles.placeholderText}>Images for this room will appear here.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.mainImageContainer, { height: imageHeight }]}>
        <Image
          key={activeImage.id}
          source={{ uri: activeImage.imageUrl }}
          style={styles.mainImage}
          resizeMode="cover"
          accessibilityLabel={`${roomName}, photo ${activeIndex + 1}`}
        />

        <View style={styles.topOverlay}>
          {activeImage.isPrimary ? (
            <View style={styles.primaryBadge}>
              <Text style={styles.primaryBadgeText}>PRIMARY PHOTO</Text>
            </View>
          ) : (
            <View />
          )}

          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {activeIndex + 1} / {sortedImages.length}
            </Text>
          </View>
        </View>

        {sortedImages.length > 1 ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous room photo"
              onPress={showPrevious}
              style={[styles.arrowButton, styles.leftArrow]}
            >
              <Text style={styles.arrowText}>‹</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next room photo"
              onPress={showNext}
              style={[styles.arrowButton, styles.rightArrow]}
            >
              <Text style={styles.arrowText}>›</Text>
            </Pressable>
          </>
        ) : null}
      </View>

      {activeImage.altText ? <Text style={styles.caption}>{activeImage.altText}</Text> : null}

      {sortedImages.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.thumbnailList}
        >
          {sortedImages.map((image, index) => (
            <Pressable
              key={image.id}
              accessibilityRole="button"
              accessibilityLabel={`View room photo ${index + 1}`}
              accessibilityState={{ selected: activeIndex === index }}
              onPress={() => setActiveIndex(index)}
              style={[styles.thumbnailButton, activeIndex === index && styles.activeThumbnail]}
            >
              <Image source={{ uri: image.imageUrl }} style={styles.thumbnail} resizeMode="cover" />
              {image.isPrimary ? (
                <View style={styles.thumbnailPrimary}>
                  <Text style={styles.thumbnailPrimaryText}>★</Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  mainImageContainer: {
    width: '100%',
    backgroundColor: '#EAF0EB',
    borderRadius: 18,
    overflow: 'hidden',
  },
  mainImage: {
    width: '100%',
    height: '100%',
  },
  topOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  primaryBadge: {
    backgroundColor: '#1D5038',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  primaryBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  counter: {
    backgroundColor: 'rgba(20,35,26,0.75)',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  arrowButton: {
    position: 'absolute',
    top: '43%',
    width: 39,
    height: 39,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftArrow: {
    left: 11,
  },
  rightArrow: {
    right: 11,
  },
  arrowText: {
    color: '#173D2B',
    fontSize: 29,
    lineHeight: 33,
    fontWeight: '700',
  },
  caption: {
    color: '#68776D',
    fontSize: 11,
    marginTop: 9,
  },
  thumbnailList: {
    gap: 9,
    paddingVertical: 12,
  },
  thumbnailButton: {
    width: 73,
    height: 61,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activeThumbnail: {
    borderColor: '#1D5038',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPrimary: {
    position: 'absolute',
    right: 3,
    top: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#1D5038',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailPrimaryText: {
    color: '#FFFFFF',
    fontSize: 10,
  },
  placeholder: {
    width: '100%',
    borderRadius: 18,
    backgroundColor: '#EAF0EB',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  placeholderIcon: {
    fontSize: 49,
    color: '#47745D',
  },
  placeholderTitle: {
    color: '#173D2B',
    fontSize: 14,
    fontWeight: '900',
    marginTop: 10,
  },
  placeholderText: {
    color: '#78877D',
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },
});
