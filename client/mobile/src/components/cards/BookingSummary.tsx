import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Booking } from '../../services/booking-api';

interface Props {
  booking: Booking;
  showReference?: boolean;
  compact?: boolean;
}

function formatPrice(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getNights(checkIn: string, checkOut: string): number {
  const start = new Date(checkIn);
  const end = new Date(checkOut);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }

  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86400000));
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detail}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function BookingSummary({ booking, showReference = true, compact = false }: Props) {
  const nights = getNights(booking.checkInDate, booking.checkOutDate);
  const location = [booking.hotel.city, booking.hotel.country].filter(Boolean).join(', ');

  return (
    <View style={[styles.card, compact && styles.compactCard]}>
      <View style={styles.header}>
        <View style={styles.hotelIcon}>
          <Text style={styles.hotelIconText}>⌂</Text>
        </View>

        <View style={styles.hotelInfo}>
          <Text style={styles.eyebrow}>YOUR RESERVATION</Text>
          <Text style={styles.hotelName}>{booking.hotel.name}</Text>
          {location ? <Text style={styles.location}>{location}</Text> : null}
        </View>
      </View>

      <View style={styles.roomSection}>
        <Text style={styles.sectionLabel}>ROOM TYPE</Text>
        <Text style={styles.roomName}>{booking.roomType.name}</Text>
      </View>

      {showReference ? (
        <View style={styles.referenceRow}>
          <Text style={styles.referenceLabel}>BOOKING REFERENCE</Text>
          <Text style={styles.referenceValue}>{booking.bookingReference}</Text>
        </View>
      ) : null}

      <View style={styles.divider} />

      <View style={styles.dateRow}>
        <View style={styles.dateColumn}>
          <Text style={styles.sectionLabel}>CHECK-IN</Text>
          <Text style={styles.dateValue}>{formatDate(booking.checkInDate)}</Text>
        </View>

        <View style={styles.nightsBadge}>
          <Text style={styles.nightsValue}>{nights}</Text>
          <Text style={styles.nightsLabel}>{nights === 1 ? 'NIGHT' : 'NIGHTS'}</Text>
        </View>

        <View style={[styles.dateColumn, styles.checkOutColumn]}>
          <Text style={styles.sectionLabel}>CHECK-OUT</Text>
          <Text style={styles.dateValue}>{formatDate(booking.checkOutDate)}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.detailsGrid}>
        <Detail label="ROOMS" value={String(booking.numberOfRooms)} />
        <Detail label="ADULTS" value={String(booking.adultCount)} />
        <Detail label="CHILDREN" value={String(booking.childCount)} />
      </View>

      <View style={styles.totalSection}>
        <View>
          <Text style={styles.totalLabel}>TOTAL BOOKING AMOUNT</Text>
          <Text style={styles.totalNote}>
            {booking.numberOfRooms} {booking.numberOfRooms === 1 ? 'room' : 'rooms'} · {nights}{' '}
            {nights === 1 ? 'night' : 'nights'}
          </Text>
        </View>

        <Text style={styles.totalAmount}>
          {formatPrice(booking.totalAmountMinor, booking.currency)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8EDE8',
    padding: 17,
    marginBottom: 16,
  },
  compactCard: {
    padding: 13,
    borderRadius: 15,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hotelIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#EAF2EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hotelIconText: {
    color: '#1D5038',
    fontSize: 29,
    fontWeight: '800',
  },
  hotelInfo: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    color: '#A47D3F',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  hotelName: {
    color: '#173D2B',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 4,
  },
  location: {
    color: '#78877D',
    fontSize: 11,
    marginTop: 3,
  },
  roomSection: {
    marginTop: 20,
  },
  sectionLabel: {
    color: '#8A948C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  roomName: {
    color: '#263C2E',
    fontSize: 14,
    fontWeight: '800',
    marginTop: 5,
  },
  referenceRow: {
    backgroundColor: '#F4F7F3',
    borderRadius: 11,
    padding: 11,
    marginTop: 14,
    gap: 5,
  },
  referenceLabel: {
    color: '#89958C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  referenceValue: {
    color: '#1D5038',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#EDF0EC',
    marginVertical: 17,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dateColumn: {
    flex: 1,
  },
  checkOutColumn: {
    alignItems: 'flex-end',
  },
  dateValue: {
    color: '#263C2E',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 7,
  },
  nightsBadge: {
    backgroundColor: '#EAF2EC',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    alignItems: 'center',
  },
  nightsValue: {
    color: '#1D5038',
    fontSize: 15,
    fontWeight: '900',
  },
  nightsLabel: {
    color: '#47745D',
    fontSize: 8,
    fontWeight: '900',
    marginTop: 2,
  },
  detailsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detail: {
    flex: 1,
    gap: 6,
  },
  detailLabel: {
    color: '#89958C',
    fontSize: 9,
    fontWeight: '900',
  },
  detailValue: {
    color: '#263C2E',
    fontSize: 13,
    fontWeight: '900',
  },
  totalSection: {
    backgroundColor: '#F5F7F3',
    borderRadius: 13,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  totalLabel: {
    color: '#78877D',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  totalNote: {
    color: '#89958C',
    fontSize: 10,
    marginTop: 5,
  },
  totalAmount: {
    color: '#1D5038',
    fontSize: 19,
    fontWeight: '900',
    flexShrink: 1,
    textAlign: 'right',
  },
});
