import React from 'react';
import { StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';

interface PriceDisplayProps {
  amountMinor: number;
  currency?: string;
  size?: 'small' | 'medium' | 'large';
  color?: string;
  weight?: 'normal' | 'semibold' | 'bold';
  showCurrency?: boolean;
  suffix?: string;
  style?: TextStyle;
  containerStyle?: ViewStyle;
}

const SIZES = {
  small: { amount: 13, currency: 10 },
  medium: { amount: 18, currency: 12 },
  large: { amount: 26, currency: 14 },
};

export default function PriceDisplay({
  amountMinor,
  currency = 'ETB',
  size = 'medium',
  color = '#174B3A',
  weight = 'bold',
  showCurrency = true,
  suffix,
  style,
  containerStyle,
}: PriceDisplayProps) {
  const safeAmount = Number.isFinite(amountMinor) ? amountMinor : 0;
  const amount = safeAmount / 100;

  const formattedAmount = new Intl.NumberFormat('en-ET', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

  const fontWeight = weight === 'normal' ? '400' : weight === 'semibold' ? '600' : '800';

  return (
    <View style={[styles.container, containerStyle]}>
      <Text
        accessibilityLabel={`${formattedAmount} ${currency}${suffix ? ` ${suffix}` : ''}`}
        style={[
          styles.amount,
          {
            fontSize: SIZES[size].amount,
            color,
            fontWeight,
          },
          style,
        ]}
      >
        {formattedAmount}
      </Text>

      {showCurrency ? (
        <Text
          style={[
            styles.currency,
            {
              fontSize: SIZES[size].currency,
              color,
              fontWeight,
            },
          ]}
        >
          {currency}
        </Text>
      ) : null}

      {suffix ? <Text style={[styles.suffix, { color }]}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 5,
  },
  amount: {
    letterSpacing: -0.5,
  },
  currency: {
    letterSpacing: 0.2,
  },
  suffix: {
    fontSize: 11,
    fontWeight: '500',
  },
});
