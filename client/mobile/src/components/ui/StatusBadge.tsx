import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, radius, spacing, fontSize, fontWeight } from '../../theme';

type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusBadgeProps {
  status: string;
  label?: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

const statusTones: Record<string, BadgeTone> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  CONFIRMED: 'success',
  PAID: 'success',
  CHECKED_IN: 'success',
  AVAILABLE: 'success',
  COMPLETED: 'success',

  PENDING: 'warning',
  PENDING_APPROVAL: 'warning',
  PROCESSING: 'warning',
  RESERVED: 'warning',

  CANCELLED: 'danger',
  CANCELED: 'danger',
  REJECTED: 'danger',
  FAILED: 'danger',
  SUSPENDED: 'danger',
  INACTIVE: 'neutral',

  REFUNDED: 'info',
  CHECKED_OUT: 'info',
};

const toneStyles = {
  success: { backgroundColor: colors.successLight, color: colors.success },
  warning: { backgroundColor: colors.warningLight, color: colors.warning },
  danger: { backgroundColor: colors.dangerLight, color: colors.danger },
  info: { backgroundColor: colors.infoLight, color: colors.info },
  neutral: { backgroundColor: colors.surfaceSecondary, color: colors.textSecondary },
};

export function StatusBadge({ status, label, tone, style }: StatusBadgeProps) {
  const normalized = status.trim().toUpperCase();
  const selectedTone = tone || statusTones[normalized] || 'neutral';
  const appearance = toneStyles[selectedTone];

  const displayLabel =
    label ||
    normalized
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Status: ${displayLabel}`}
      style={[styles.badge, { backgroundColor: appearance.backgroundColor }, style]}
    >
      <View style={[styles.dot, { backgroundColor: appearance.color }]} />
      <Text style={[styles.text, { color: appearance.color }]}>{displayLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  text: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
  },
});

export default StatusBadge;
