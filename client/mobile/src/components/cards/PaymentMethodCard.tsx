import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { PaymentMethod } from '../../features/payments/payments.types';
import type { HotelPaymentAccount } from '../../features/payments/payment-accounts.api';

interface PaymentMethodCardProps {
  method: PaymentMethod;
  selected: boolean;
  onSelect: (method: PaymentMethod) => void;
  account?: HotelPaymentAccount;
  disabled?: boolean;
}

const COLORS = {
  primary: '#174B3A',
  primaryDark: '#10382C',
  light: '#E8F2ED',
  gold: '#D6AC62',
  text: '#17211D',
  muted: '#84918A',
  border: '#E6EBE7',
  white: '#FFFFFF',
  background: '#F5F7F5',
};

const METHOD_DETAILS: Record<PaymentMethod, { title: string; description: string; icon: string }> =
  {
    PAY_AT_HOTEL: {
      title: 'Pay at Hotel',
      description: 'Pay directly at the hotel. Hotel staff will verify and record your payment.',
      icon: '⌂',
    },
    BANK_TRANSFER: {
      title: 'Bank Transfer',
      description: 'Transfer the payment to the hotel’s verified bank account.',
      icon: '▤',
    },
    CBE: {
      title: 'Commercial Bank of Ethiopia',
      description: 'Use the hotel’s verified CBE payment destination.',
      icon: '▥',
    },
    TELEBIRR: {
      title: 'Telebirr',
      description: 'Pay using the hotel’s verified Telebirr phone number.',
      icon: '◉',
    },
  };

export default function PaymentMethodCard({
  method,
  selected,
  onSelect,
  account,
  disabled = false,
}: PaymentMethodCardProps) {
  const details = METHOD_DETAILS[method];

  const accountNumber = account?.accountNumber || account?.phoneNumber || null;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => onSelect(method)}
      style={({ pressed }) => [
        styles.card,
        selected && styles.selectedCard,
        pressed && !disabled && styles.pressedCard,
        disabled && styles.disabledCard,
      ]}
    >
      <View style={[styles.iconContainer, selected && styles.selectedIcon]}>
        <Text style={[styles.icon, selected && styles.selectedIconText]}>{details.icon}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>{details.title}</Text>

        <Text style={styles.description}>{details.description}</Text>

        {selected && account ? (
          <View style={styles.accountContainer}>
            <View style={styles.accountDivider} />

            <Text style={styles.accountHeading}>VERIFIED HOTEL PAYMENT DETAILS</Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Provider</Text>
              <Text style={styles.detailValue}>{account.providerName}</Text>
            </View>

            {accountNumber ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>
                  {account.accountNumber ? 'Account number' : 'Phone number'}
                </Text>
                <Text selectable style={styles.detailValue}>
                  {accountNumber}
                </Text>
              </View>
            ) : null}

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Account holder</Text>
              <Text style={styles.detailValue}>{account.accountHolderName}</Text>
            </View>

            {account.instructions ? (
              <View style={styles.instructionsContainer}>
                <Text style={styles.instructionsLabel}>Instructions</Text>
                <Text style={styles.instructions}>{account.instructions}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioInner} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    gap: 13,
  },
  selectedCard: {
    borderColor: COLORS.primary,
    borderWidth: 1.6,
    backgroundColor: '#F5FAF7',
  },
  pressedCard: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabledCard: {
    opacity: 0.5,
  },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIcon: {
    backgroundColor: COLORS.primary,
  },
  icon: {
    fontSize: 23,
    color: COLORS.primary,
    fontWeight: '700',
  },
  selectedIconText: {
    color: COLORS.white,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
  },
  description: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 1.6,
    borderColor: '#C8D1CB',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  radioSelected: {
    borderColor: COLORS.primary,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  accountContainer: {
    marginTop: 12,
  },
  accountDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  accountHeading: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 9,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 11,
    flex: 1,
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
    flex: 1.5,
    textAlign: 'right',
  },
  instructionsContainer: {
    backgroundColor: COLORS.light,
    padding: 11,
    borderRadius: 10,
    marginTop: 3,
  },
  instructionsLabel: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 5,
  },
  instructions: {
    color: COLORS.text,
    fontSize: 11,
    lineHeight: 17,
  },
});
