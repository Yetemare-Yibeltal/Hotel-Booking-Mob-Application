import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { useMyReviews } from '../../src/features/reviews/reviews.hooks';
import type { Review } from '../../src/features/reviews/reviews.types';

const copy = {
  en: {
    title: 'My Reviews',
    subtitle: 'Your feedback and hotel responses',
    loading: 'Loading your reviews...',
    empty: 'No reviews yet',
    emptyText: 'Reviews you write after completed stays will appear here.',
    response: 'Hotel response',
    booking: 'Booking',
    submitted: 'Submitted',
    rating: 'Your rating',
    error: 'Could not load your reviews.',
    retry: 'Please pull down to try again.',
  },
  am: {
    title: 'የእኔ ግምገማዎች',
    subtitle: 'አስተያየቶችዎ እና የሆቴል ምላሾች',
    loading: 'ግምገማዎችዎን በመጫን ላይ...',
    empty: 'እስካሁን ግምገማ የለም',
    emptyText: 'ከቆይታዎ በኋላ የሚጽፏቸው ግምገማዎች እዚህ ይታያሉ።',
    response: 'የሆቴሉ ምላሽ',
    booking: 'ቦታ ማስያዣ',
    submitted: 'የተላከበት ቀን',
    rating: 'የእርስዎ ደረጃ',
    error: 'ግምገማዎችን መጫን አልተቻለም።',
    retry: 'እንደገና ለመሞከር ወደ ታች ይጎትቱ።',
  },
};

function ReviewCard({ review, labels }: { review: Review; labels: (typeof copy)['en'] }) {
  const date = new Date(review.createdAt);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.hotelIcon}>
          <Text style={styles.hotelIconText}>⌂</Text>
        </View>
        <View style={styles.hotelInfo}>
          <Text style={styles.hotelName}>{review.hotel?.name ?? 'Hotel'}</Text>
          <Text style={styles.bookingReference}>
            {labels.booking}: {review.booking?.bookingReference ?? '—'}
          </Text>
        </View>
        <Text style={styles.rating}>★ {review.rating}/5</Text>
      </View>

      <View style={styles.stars}>
        {Array.from({ length: 5 }, (_, index) => (
          <Text key={index} style={[styles.star, index < review.rating && styles.activeStar]}>
            ★
          </Text>
        ))}
      </View>

      {!!review.title && <Text style={styles.reviewTitle}>{review.title}</Text>}

      <Text style={styles.comment}>{review.comment}</Text>

      <Text style={styles.date}>
        {labels.submitted}: {Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString()}
      </Text>

      {!!review.response && (
        <View style={styles.responseBox}>
          <Text style={styles.responseTitle}>{labels.response}</Text>
          {!!review.respondedBy?.fullName && (
            <Text style={styles.responseAuthor}>{review.respondedBy.fullName}</Text>
          )}
          <Text style={styles.responseText}>{review.response}</Text>
        </View>
      )}
    </View>
  );
}

export default function MyReviewsScreen() {
  const router = useRouter();
  const { language } = useAppLanguage();
  const labels = copy[language === 'am' ? 'am' : 'en'];

  const { reviews, isLoading, error, refreshReviews } = useMyReviews();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void refreshReviews();
  }, [refreshReviews]);

  async function handleRefresh() {
    setRefreshing(true);
    await refreshReviews();
    setRefreshing(false);
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: labels.title,
          headerBackTitle: language === 'am' ? 'ተመለስ' : 'Back',
        }}
      />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>GRACE HOTEL PLATFORM</Text>
          <Text style={styles.heading}>{labels.title}</Text>
          <Text style={styles.subtitle}>{labels.subtitle}</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>
              {reviews.length} {language === 'am' ? 'ግምገማዎች' : 'reviews'}
            </Text>
          </View>
        </View>

        {isLoading && reviews.length === 0 ? (
          <View style={styles.state}>
            <ActivityIndicator size="large" color="#B77935" />
            <Text style={styles.stateText}>{labels.loading}</Text>
          </View>
        ) : error && reviews.length === 0 ? (
          <View style={styles.state}>
            <Text style={styles.stateIcon}>!</Text>
            <Text style={styles.stateTitle}>{labels.error}</Text>
            <Text style={styles.stateText}>{labels.retry}</Text>
          </View>
        ) : reviews.length === 0 ? (
          <View style={styles.state}>
            <Text style={styles.stateIcon}>☆</Text>
            <Text style={styles.stateTitle}>{labels.empty}</Text>
            <Text style={styles.stateText}>{labels.emptyText}</Text>
          </View>
        ) : (
          reviews.map((review) => <ReviewCard key={review.id} review={review} labels={labels} />)
        )}

        <Text style={styles.footer}>
          {language === 'am'
            ? 'አስተያየትዎ አገልግሎታችንን ለማሻሻል ይረዳናል።'
            : 'Your feedback helps hotels improve their services.'}
        </Text>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F5F1' },
  content: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 48 },
  hero: {
    backgroundColor: '#182B27',
    borderRadius: 24,
    padding: 25,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: "#29413A",
  },
  eyebrow: { color: '#D5B27B', fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  heading: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', marginTop: 12 },
  subtitle: { color: '#D4DDD8', fontSize: 14, marginTop: 7, lineHeight: 21 },
  countBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF1A',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 18,
  },
  countText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 21,
    padding: 19,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: "#EAE7DF",
    shadowColor: "#263A34",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 9,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#ECE8E0',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  hotelIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#F3EBDD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelIconText: { fontSize: 24, color: '#92652F' },
  hotelInfo: { flex: 1, marginLeft: 11 },
  hotelName: { color: '#20332E', fontSize: 15, fontWeight: '800' },
  bookingReference: { color: '#88877F', fontSize: 11, marginTop: 4 },
  rating: { color: '#A66C25', fontWeight: '800', fontSize: 13 },
  stars: { flexDirection: 'row', marginTop: 17, marginBottom: 9 },
  star: { fontSize: 19, color: '#D8D5CF', marginRight: 3 },
  activeStar: { color: '#D79B3E' },
  reviewTitle: { color: '#263A34', fontWeight: '800', fontSize: 16, marginBottom: 6 },
  comment: { color: '#555B56', fontSize: 14, lineHeight: 23 },
  date: { color: '#92918B', fontSize: 11, marginTop: 13 },
  responseBox: {
    backgroundColor: '#F5F7F4',
    borderLeftWidth: 3,
    borderLeftColor: '#B77935',
    borderRadius: 10,
    padding: 15,
    marginTop: 18,
  },
  responseTitle: { color: '#52645A', fontSize: 12, fontWeight: '800' },
  responseAuthor: { color: '#263A34', fontSize: 12, fontWeight: '700', marginTop: 6 },
  responseText: { color: '#59635D', fontSize: 13, lineHeight: 20, marginTop: 5 },
  state: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 34,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ECE8E0',
  },
  stateIcon: { color: '#B77935', fontSize: 42, fontWeight: '700' },
  stateTitle: { color: '#263A34', fontSize: 17, fontWeight: '800', marginTop: 12 },
  stateText: { color: '#81837D', fontSize: 13, textAlign: 'center', marginTop: 9, lineHeight: 20 },
  footer: { color: '#88877F', fontSize: 12, textAlign: 'center', marginTop: 24 },
});
