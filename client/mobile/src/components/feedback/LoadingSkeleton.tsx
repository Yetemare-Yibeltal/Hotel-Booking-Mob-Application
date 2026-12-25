import React from 'react';
import { StyleSheet, View } from 'react-native';

type SkeletonVariant = 'hotel' | 'room' | 'booking' | 'compact';

interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  count?: number;
}

const COLORS = {
  base: '#E8EDE9',
  highlight: '#F3F6F3',
};

function SkeletonBlock({
  width,
  height,
  radius = 9,
}: {
  width: number | `${number}%`;
  height: number;
  radius?: number;
}) {
  return <View style={[styles.block, { width, height, borderRadius: radius }]} />;
}

function HotelSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonBlock width="100%" height={155} radius={15} />
      <View style={styles.cardContent}>
        <SkeletonBlock width="72%" height={17} />
        <SkeletonBlock width="45%" height={12} />
        <View style={styles.row}>
          <SkeletonBlock width={65} height={12} />
          <SkeletonBlock width={85} height={12} />
        </View>
      </View>
    </View>
  );
}

function RoomSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.roomRow}>
        <SkeletonBlock width={105} height={110} radius={13} />
        <View style={styles.roomContent}>
          <SkeletonBlock width="78%" height={16} />
          <SkeletonBlock width="92%" height={11} />
          <SkeletonBlock width="60%" height={11} />
          <View style={styles.roomFooter}>
            <SkeletonBlock width={70} height={16} />
            <SkeletonBlock width={65} height={30} radius={9} />
          </View>
        </View>
      </View>
    </View>
  );
}

function BookingSkeleton() {
  return (
    <View style={styles.bookingCard}>
      <View style={styles.row}>
        <SkeletonBlock width="55%" height={16} />
        <SkeletonBlock width={70} height={23} radius={12} />
      </View>
      <SkeletonBlock width="75%" height={12} />
      <SkeletonBlock width="48%" height={12} />
      <View style={styles.row}>
        <SkeletonBlock width={90} height={13} />
        <SkeletonBlock width={75} height={13} />
      </View>
    </View>
  );
}

function CompactSkeleton() {
  return (
    <View style={styles.compactRow}>
      <SkeletonBlock width={48} height={48} radius={13} />
      <View style={styles.compactContent}>
        <SkeletonBlock width="65%" height={14} />
        <SkeletonBlock width="88%" height={11} />
      </View>
    </View>
  );
}

export default function LoadingSkeleton({ variant = 'hotel', count = 2 }: LoadingSkeletonProps) {
  const safeCount = Math.max(1, Math.min(Math.floor(count), 10));

  return (
    <View style={styles.container}>
      {Array.from({ length: safeCount }, (_, index) => (
        <View key={`${variant}-${index}`}>
          {variant === 'hotel' && <HotelSkeleton />}
          {variant === 'room' && <RoomSkeleton />}
          {variant === 'booking' && <BookingSkeleton />}
          {variant === 'compact' && <CompactSkeleton />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 12,
  },
  block: {
    backgroundColor: COLORS.base,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E6EBE7',
    padding: 13,
    gap: 12,
  },
  cardContent: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  roomRow: {
    flexDirection: 'row',
    gap: 13,
  },
  roomContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 3,
    gap: 8,
  },
  roomFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6EBE7',
    padding: 16,
    gap: 13,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    gap: 13,
  },
  compactContent: {
    flex: 1,
    gap: 9,
  },
});
