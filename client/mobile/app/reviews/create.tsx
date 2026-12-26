import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { useCreateReview } from '../../src/features/reviews/reviews.hooks';
import { validateReview } from '../../src/schemas/review.schema';

const copy = {
  en: {
    title: 'Write a Review',
    subtitle: 'Share your experience with this hotel.',
    hotel: 'Your stay',
    rating: 'How would you rate your stay?',
    poor: 'Poor',
    excellent: 'Excellent',
    titleLabel: 'Review title (optional)',
    titlePlaceholder: 'Summarize your experience',
    comment: 'Your review',
    commentPlaceholder: 'Tell us about your stay, service, cleanliness and experience...',
    submit: 'Submit Review',
    submitting: 'Submitting...',
    required: 'Please complete the required fields.',
    success: 'Thank you for your review!',
    successTitle: 'Review submitted',
    failed: 'Unable to submit your review. Please try again.',
    ok: 'OK',
    characters: 'characters',
  },
  am: {
    title: 'ግምገማ ይጻፉ',
    subtitle: 'ስለ ሆቴሉ ቆይታዎ ልምድ ያጋሩ።',
    hotel: 'ቆይታዎ',
    rating: 'ቆይታዎን እንዴት ይገመግማሉ?',
    poor: 'ደካማ',
    excellent: 'በጣም ጥሩ',
    titleLabel: 'የግምገማ ርዕስ (አማራጭ)',
    titlePlaceholder: 'ልምድዎን በአጭሩ ይግለጹ',
    comment: 'ግምገማዎ',
    commentPlaceholder: 'ስለ ቆይታዎ፣ አገልግሎት፣ ንጽህና እና ልምድዎ ይጻፉ...',
    submit: 'ግምገማ ይላኩ',
    submitting: 'በመላክ ላይ...',
    required: 'እባክዎ አስፈላጊዎቹን መስኮች ይሙሉ።',
    success: 'ስለ ግምገማዎ እናመሰግናለን!',
    successTitle: 'ግምገማው ተልኳል',
    failed: 'ግምገማውን መላክ አልተቻለም። እንደገና ይሞክሩ።',
    ok: 'እሺ',
    characters: 'ቁምፊዎች',
  },
};

export default function CreateReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    bookingId?: string;
    hotelName?: string;
  }>();

  const { language } = useAppLanguage();
  const labels = copy[language === 'am' ? 'am' : 'en'];

  const bookingId = typeof params.bookingId === 'string' ? params.bookingId : '';
  const hotelName = typeof params.hotelName === 'string' ? params.hotelName : '';

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [validationMessage, setValidationMessage] = useState('');

  const { submitReview, isSubmitting, error } = useCreateReview();

  async function handleSubmit() {
    if (!bookingId) {
      setValidationMessage(labels.required);
      return;
    }

    const result = validateReview({
      bookingId,
      rating,
      title,
      comment,
    });

    if (!result.valid) {
      setValidationMessage(
        result.errors.comment ?? result.errors.rating ?? result.errors.title ?? labels.required,
      );
      return;
    }

    setValidationMessage('');

    try {
      await submitReview({
        bookingId,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      });

      Alert.alert(labels.successTitle, labels.success, [
        {
          text: labels.ok,
          onPress: () => router.replace('/reviews'),
        },
      ]);
    } catch {
      setValidationMessage(error ?? labels.failed);
    }
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: labels.title,
          headerBackTitle: language === 'am' ? 'ተመለስ' : 'Back',
        }}
      />

      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>YOUR EXPERIENCE MATTERS</Text>
            <Text style={styles.heading}>{labels.title}</Text>
            <Text style={styles.subtitle}>{labels.subtitle}</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.sectionLabel}>{labels.hotel}</Text>
            <View style={styles.hotelBox}>
              <Text style={styles.hotelIcon}>⌂</Text>
              <Text style={styles.hotelName}>
                {hotelName || (language === 'am' ? 'የተጠናቀቀ ቆይታዎ' : 'Your completed stay')}
              </Text>
            </View>

            <Text style={styles.label}>{labels.rating}</Text>
            <View style={styles.ratingContainer}>
              {Array.from({ length: 5 }, (_, index) => {
                const value = index + 1;
                const selected = value <= rating;

                return (
                  <Pressable
                    key={value}
                    onPress={() => setRating(value)}
                    accessibilityRole="button"
                    accessibilityLabel={`${value} stars`}
                    style={styles.starButton}
                  >
                    <Text style={[styles.star, selected && styles.selectedStar]}>★</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.ratingLabels}>
              <Text style={styles.ratingHint}>{labels.poor}</Text>
              <Text style={styles.ratingValue}>{rating}/5</Text>
              <Text style={styles.ratingHint}>{labels.excellent}</Text>
            </View>

            <Text style={styles.label}>{labels.titleLabel}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={labels.titlePlaceholder}
              placeholderTextColor="#A4A39D"
              maxLength={150}
              style={styles.input}
            />

            <View style={styles.commentHeader}>
              <Text style={styles.label}>{labels.comment}</Text>
              <Text style={styles.counter}>{comment.length}/3000</Text>
            </View>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder={labels.commentPlaceholder}
              placeholderTextColor="#A4A39D"
              multiline
              textAlignVertical="top"
              maxLength={3000}
              style={[styles.input, styles.textArea]}
            />

            {!!validationMessage && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{validationMessage}</Text>
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting || !bookingId}
              style={({ pressed }) => [
                styles.submitButton,
                (pressed || isSubmitting || !bookingId) && styles.submitDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitText}>{labels.submit}</Text>
              )}
            </Pressable>

            {!bookingId && <Text style={styles.missingBooking}>{labels.required}</Text>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F5F1' },
  content: { padding: 20, paddingBottom: 40 },
  hero: {
    backgroundColor: '#182B27',
    borderRadius: 22,
    padding: 24,
    marginBottom: 20,
  },
  eyebrow: { color: '#D5B27B', fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  heading: { color: '#FFFFFF', fontSize: 27, fontWeight: '800', marginTop: 12 },
  subtitle: { color: '#D4DDD8', fontSize: 14, lineHeight: 21, marginTop: 7 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#ECE8E0',
  },
  sectionLabel: { color: '#898981', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  hotelBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F4EF',
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    marginBottom: 23,
  },
  hotelIcon: { fontSize: 25, color: '#A66C25', marginRight: 12 },
  hotelName: { flex: 1, color: '#263A34', fontSize: 15, fontWeight: '800' },
  label: { color: '#263A34', fontSize: 14, fontWeight: '800', marginBottom: 10 },
  ratingContainer: { flexDirection: 'row', justifyContent: 'center', marginVertical: 10 },
  starButton: { paddingHorizontal: 8, paddingVertical: 4 },
  star: { color: '#D8D5CF', fontSize: 39 },
  selectedStar: { color: '#D79B3E' },
  ratingLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  ratingHint: { color: '#92918B', fontSize: 11 },
  ratingValue: { color: '#A66C25', fontWeight: '800', fontSize: 13 },
  input: {
    backgroundColor: '#FAFAF8',
    borderWidth: 1,
    borderColor: '#E8E5DD',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#263A34',
    fontSize: 14,
    marginBottom: 20,
  },
  commentHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  counter: { color: '#92918B', fontSize: 11 },
  textArea: { minHeight: 145, lineHeight: 21 },
  errorBox: {
    backgroundColor: '#FFF1EE',
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
  },
  errorText: { color: '#B54735', fontSize: 13, lineHeight: 19 },
  submitButton: {
    backgroundColor: '#A66C25',
    borderRadius: 13,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  submitDisabled: { opacity: 0.55 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  missingBooking: { color: '#B54735', fontSize: 12, textAlign: 'center', marginTop: 12 },
});
