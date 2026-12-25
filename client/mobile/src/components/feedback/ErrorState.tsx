import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface ErrorStateProps {
  title?: string;
  description: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
}

const COLORS = {
  primary: '#174B3A',
  light: '#E8F2ED',
  error: '#B42318',
  errorLight: '#FDECEC',
  text: '#17211D',
  muted: '#84918A',
  white: '#FFFFFF',
};

export default function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  retryLabel = 'Try again',
  compact = false,
}: ErrorStateProps) {
  return (
    <View style={[styles.container, compact && styles.compact]}>
      <View style={[styles.iconCircle, compact && styles.compactIcon]}>
        <Text style={styles.icon}>!</Text>
      </View>

      <Text style={[styles.title, compact && styles.compactTitle]}>{title}</Text>

      <Text style={styles.description}>{description}</Text>

      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={retryLabel}
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryIcon}>↻</Text>
          <Text style={styles.retryText}>{retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 42,
  },
  compact: {
    paddingVertical: 24,
  },
  iconCircle: {
    width: 78,
    height: 78,
    borderRadius: 26,
    backgroundColor: COLORS.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  compactIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    marginBottom: 14,
  },
  icon: {
    color: COLORS.error,
    fontSize: 38,
    fontWeight: '900',
  },
  title: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 26,
    textAlign: 'center',
  },
  compactTitle: {
    fontSize: 16,
  },
  description: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 320,
  },
  retryButton: {
    minHeight: 46,
    paddingHorizontal: 21,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 22,
  },
  retryIcon: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
  },
  retryText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
