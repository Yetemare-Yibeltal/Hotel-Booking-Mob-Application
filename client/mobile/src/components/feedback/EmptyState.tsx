import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

const COLORS = {
  primary: '#174B3A',
  light: '#E8F2ED',
  gold: '#D6AC62',
  text: '#17211D',
  muted: '#84918A',
  white: '#FFFFFF',
};

export default function EmptyState({
  title,
  description,
  icon = '◇',
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, compact && styles.compact]}>
      <View style={[styles.iconCircle, compact && styles.compactIcon]}>
        <Text style={[styles.icon, compact && styles.compactIconText]}>{icon}</Text>
        <View style={styles.goldDot} />
      </View>

      <Text style={[styles.title, compact && styles.compactTitle]}>{title}</Text>

      <Text style={styles.description}>{description}</Text>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
          <Text style={styles.actionArrow}>→</Text>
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
    width: 88,
    height: 88,
    borderRadius: 28,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  compactIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    marginBottom: 15,
  },
  icon: {
    fontSize: 38,
    color: COLORS.primary,
    fontWeight: '700',
  },
  compactIconText: {
    fontSize: 29,
  },
  goldDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.gold,
    top: 12,
    right: 12,
  },
  title: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 26,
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
  actionButton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 22,
  },
  actionText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  actionArrow: {
    color: COLORS.gold,
    fontSize: 18,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
});
