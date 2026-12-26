import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { useHotelDetails } from '../../src/features/hotels/hotels.hooks';

type GalleryImage = {
  id: string;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
  roomName: string;
};

export default function HotelGalleryScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug?: string }>();
  const { language, isLanguageReady } = useAppLanguage();

  const { hotel, loading, error, refresh } = useHotelDetails(slug ?? '', language);

  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [failedImages, setFailedImages] = useState<string[]>([]);

  const isAm = language === 'am';

  const copy = {
    title: isAm ? 'የሆቴል ፎቶዎች' : 'Hotel Gallery',
    subtitle: isAm ? 'የክፍሎችን ፎቶዎች ይመልከቱ' : 'Explore photos of our available room types',
    photos: isAm ? 'ፎቶዎች' : 'Photos',
    rooms: isAm ? 'የክፍል ዓይነቶች' : 'Room types',
    primary: isAm ? 'ዋና ፎቶ' : 'Primary photo',
    noPhotosTitle: isAm ? 'እስካሁን ፎቶ የለም' : 'No photos available yet',
    noPhotosDescription: isAm
      ? 'ለዚህ ሆቴል የተጫኑ የክፍል ፎቶዎች እዚህ ይታያሉ።'
      : 'Room photos uploaded for this hotel will appear here.',
    loading: isAm ? 'ፎቶዎችን በመጫን ላይ...' : 'Loading gallery...',
    errorTitle: isAm ? 'ፎቶዎችን መጫን አልተቻለም' : 'Unable to load gallery',
    retry: isAm ? 'እንደገና ይሞክሩ' : 'Try again',
    back: isAm ? 'ተመለስ' : 'Back',
    close: isAm ? 'ዝጋ' : 'Close',
    imageUnavailable: isAm ? 'ፎቶው አይገኝም' : 'Image unavailable',
    previous: isAm ? 'ቀዳሚ ፎቶ' : 'Previous photo',
    next: isAm ? 'ቀጣይ ፎቶ' : 'Next photo',
    imageOf: isAm ? 'ከ' : 'of',
  };

  const images = useMemo<GalleryImage[]>(() => {
    if (!hotel?.roomTypes) {
      return [];
    }

    return hotel.roomTypes
      .flatMap((roomType) =>
        (roomType.images ?? []).map((image) => ({
          ...image,
          roomName: roomType.name,
        })),
      )
      .sort((a, b) => {
        if (a.isPrimary !== b.isPrimary) {
          return a.isPrimary ? -1 : 1;
        }

        return a.sortOrder - b.sortOrder;
      });
  }, [hotel]);

  const roomGroups = useMemo(() => {
    if (!hotel?.roomTypes) {
      return [];
    }

    return hotel.roomTypes
      .map((roomType) => ({
        id: roomType.id,
        name: roomType.name,
        images: images.filter((image) => image.roomName === roomType.name),
      }))
      .filter((group) => group.images.length > 0);
  }, [hotel, images]);

  const markImageFailed = (imageId: string) => {
    setFailedImages((current) => (current.includes(imageId) ? current : [...current, imageId]));
  };

  const openImage = (image: GalleryImage) => {
    const index = images.findIndex((item) => item.id === image.id);

    if (index >= 0) {
      setSelectedImage(index);
    }
  };

  const closeViewer = () => setSelectedImage(null);

  const showPrevious = () => {
    setSelectedImage((current) => {
      if (current === null || images.length === 0) {
        return current;
      }

      return (current - 1 + images.length) % images.length;
    });
  };

  const showNext = () => {
    setSelectedImage((current) => {
      if (current === null || images.length === 0) {
        return current;
      }

      return (current + 1) % images.length;
    });
  };

  if (!slug) {
    return (
      <View style={styles.centerState}>
        <Ionicons name="alert-circle-outline" size={48} color="#DC6B55" />
        <Text style={styles.stateTitle}>{copy.errorTitle}</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>{copy.back}</Text>
        </Pressable>
      </View>
    );
  }

  if (!isLanguageReady || loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color="#167D75" />
        <Text style={styles.stateDescription}>{copy.loading}</Text>
      </View>
    );
  }

  if (error || !hotel) {
    return (
      <View style={styles.centerState}>
        <Ionicons name="cloud-offline-outline" size={48} color="#DC6B55" />
        <Text style={styles.stateTitle}>{copy.errorTitle}</Text>
        <Text style={styles.stateDescription}>{error || copy.errorTitle}</Text>
        <Pressable style={styles.primaryButton} onPress={() => void refresh()}>
          <Ionicons name="refresh" size={18} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>{copy.retry}</Text>
        </Pressable>
      </View>
    );
  }

  const activeImage = selectedImage !== null ? images[selectedImage] : null;

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copy.back}
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={22} color="#172B35" />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>{copy.title}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {hotel.name}
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons name="images-outline" size={22} color="#167D75" />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.intro}>
          <View style={styles.introIcon}>
            <Ionicons name="camera-outline" size={25} color="#167D75" />
          </View>

          <View style={styles.introText}>
            <Text style={styles.hotelName}>{hotel.name}</Text>
            <Text style={styles.introDescription}>{copy.subtitle}</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="images-outline" size={20} color="#167D75" />
            <Text style={styles.statNumber}>{images.length}</Text>
            <Text style={styles.statLabel}>{copy.photos}</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="bed-outline" size={20} color="#167D75" />
            <Text style={styles.statNumber}>{roomGroups.length}</Text>
            <Text style={styles.statLabel}>{copy.rooms}</Text>
          </View>
        </View>

        {images.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="image-outline" size={38} color="#167D75" />
            </View>
            <Text style={styles.emptyTitle}>{copy.noPhotosTitle}</Text>
            <Text style={styles.emptyDescription}>{copy.noPhotosDescription}</Text>
          </View>
        ) : (
          roomGroups.map((group) => (
            <View key={group.id} style={styles.roomSection}>
              <View style={styles.sectionHeading}>
                <View style={styles.sectionTitleRow}>
                  <Ionicons name="bed-outline" size={20} color="#167D75" />
                  <Text style={styles.sectionTitle}>{group.name}</Text>
                </View>
                <Text style={styles.photoCount}>
                  {group.images.length} {copy.photos.toLowerCase()}
                </Text>
              </View>

              <View style={styles.imageGrid}>
                {group.images.map((image) => {
                  const failed = failedImages.includes(image.id);

                  return (
                    <Pressable
                      key={image.id}
                      style={styles.imageCard}
                      onPress={() => !failed && openImage(image)}
                      accessibilityRole="button"
                      accessibilityLabel={image.altText || group.name}
                    >
                      {failed ? (
                        <View style={styles.imageFallback}>
                          <Ionicons name="image-outline" size={32} color="#89999D" />
                          <Text style={styles.fallbackText}>{copy.imageUnavailable}</Text>
                        </View>
                      ) : (
                        <Image
                          source={{ uri: image.imageUrl }}
                          style={styles.thumbnail}
                          resizeMode="cover"
                          onError={() => markImageFailed(image.id)}
                        />
                      )}

                      {image.isPrimary && (
                        <View style={styles.primaryBadge}>
                          <Ionicons name="star" size={11} color="#FFFFFF" />
                          <Text style={styles.primaryBadgeText}>{copy.primary}</Text>
                        </View>
                      )}

                      <View style={styles.imageOverlay}>
                        <Ionicons name="expand-outline" size={19} color="#FFFFFF" />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={selectedImage !== null}
        animationType="fade"
        presentationStyle="fullScreen"
        onRequestClose={closeViewer}
        statusBarTranslucent
      >
        <View style={styles.viewer}>
          <View style={styles.viewerHeader}>
            <Text style={styles.viewerHotelName} numberOfLines={1}>
              {hotel.name}
            </Text>

            <Pressable
              onPress={closeViewer}
              accessibilityRole="button"
              accessibilityLabel={copy.close}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={26} color="#FFFFFF" />
            </Pressable>
          </View>

          {activeImage && (
            <>
              <View style={styles.viewerImageArea}>
                {failedImages.includes(activeImage.id) ? (
                  <View style={styles.viewerFallback}>
                    <Ionicons name="image-outline" size={54} color="#AAB6B8" />
                    <Text style={styles.viewerFallbackText}>{copy.imageUnavailable}</Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: activeImage.imageUrl }}
                    style={styles.fullImage}
                    resizeMode="contain"
                    onError={() => markImageFailed(activeImage.id)}
                  />
                )}

                {images.length > 1 && (
                  <>
                    <Pressable
                      style={[styles.viewerArrow, styles.previousArrow]}
                      onPress={showPrevious}
                      accessibilityRole="button"
                      accessibilityLabel={copy.previous}
                    >
                      <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
                    </Pressable>

                    <Pressable
                      style={[styles.viewerArrow, styles.nextArrow]}
                      onPress={showNext}
                      accessibilityRole="button"
                      accessibilityLabel={copy.next}
                    >
                      <Ionicons name="chevron-forward" size={28} color="#FFFFFF" />
                    </Pressable>
                  </>
                )}
              </View>

              <View style={styles.viewerFooter}>
                <Text style={styles.viewerRoomName}>{activeImage.roomName}</Text>

                {activeImage.altText ? (
                  <Text style={styles.viewerCaption}>{activeImage.altText}</Text>
                ) : null}

                <Text style={styles.viewerCounter}>
                  {(selectedImage ?? 0) + 1} {copy.imageOf} {images.length}
                </Text>
              </View>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F5F8F8',
  },
  header: {
    minHeight: 76,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E8EEEE',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#F0F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: 13,
  },
  headerTitle: {
    color: '#172B35',
    fontSize: 17,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#748589',
    fontSize: 12,
    marginTop: 3,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#E8F4F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 18,
    paddingBottom: 36,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  introIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: '#E3F1EF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  introText: {
    flex: 1,
    marginLeft: 13,
  },
  hotelName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#172B35',
  },
  introDescription: {
    fontSize: 13,
    color: '#748589',
    marginTop: 4,
    lineHeight: 19,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 25,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8EEEE',
  },
  statNumber: {
    fontSize: 23,
    fontWeight: '800',
    color: '#172B35',
    marginTop: 9,
  },
  statLabel: {
    fontSize: 12,
    color: '#748589',
    marginTop: 3,
  },
  roomSection: {
    marginBottom: 27,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 9,
  },
  sectionTitle: {
    color: '#172B35',
    fontSize: 16,
    fontWeight: '800',
    flexShrink: 1,
  },
  photoCount: {
    color: '#748589',
    fontSize: 11,
    marginLeft: 8,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 13,
  },
  imageCard: {
    width: '48.5%',
    aspectRatio: 1.08,
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: '#E5ECEB',
    borderWidth: 1,
    borderColor: '#E1EAE8',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  primaryBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#12665F',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  primaryBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  imageOverlay: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: 'rgba(20, 38, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
  },
  fallbackText: {
    fontSize: 10,
    color: '#748589',
    textAlign: 'center',
    marginTop: 7,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 25,
    paddingVertical: 35,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEEE',
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: '#E8F4F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#172B35',
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 13,
    color: '#748589',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 9,
  },
  centerState: {
    flex: 1,
    backgroundColor: '#F5F8F8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#172B35',
    textAlign: 'center',
    marginTop: 15,
  },
  stateDescription: {
    fontSize: 13,
    color: '#748589',
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 9,
  },
  primaryButton: {
    marginTop: 20,
    paddingHorizontal: 22,
    paddingVertical: 13,
    backgroundColor: '#167D75',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  viewer: {
    flex: 1,
    backgroundColor: '#101719',
    paddingTop: StatusBar.currentHeight ?? 20,
  },
  viewerHeader: {
    minHeight: 66,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewerHotelName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 12,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#263437',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerImageArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  viewerArrow: {
    position: 'absolute',
    top: '45%',
    width: 48,
    height: 48,
    borderRadius: 17,
    backgroundColor: 'rgba(45, 60, 63, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previousArrow: {
    left: 13,
  },
  nextArrow: {
    right: 13,
  },
  viewerFooter: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#293638',
    alignItems: 'center',
  },
  viewerRoomName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  viewerCaption: {
    color: '#C0CECE',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  viewerCounter: {
    color: '#9BAEAE',
    fontSize: 12,
    marginTop: 9,
  },
  viewerFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerFallbackText: {
    color: '#AAB6B8',
    fontSize: 13,
    marginTop: 10,
  },
});
