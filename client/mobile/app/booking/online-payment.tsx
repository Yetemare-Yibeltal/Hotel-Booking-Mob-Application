import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

function getParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

export default function OnlinePaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const bookingReference = getParam(params.bookingReference).trim();
  const hotelSlug = getParam(params.hotelSlug).trim();

  function openPaymentOptions() {
    if (!bookingReference) {
      router.replace('/(tabs)/bookings' as never);
      return;
    }

    router.replace({
      pathname: '/booking/payment',
      params: { bookingReference, hotelSlug },
    } as never);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>SECURE BOOKING PLATFORM</Text>
        <Text style={styles.title}>Online payment</Text>
        <Text style={styles.subtitle}>
          Information about online payment availability for your reservation.
        </Text>
      </View>

      {bookingReference ? (
        <View style={styles.referenceCard}>
          <Text style={styles.referenceLabel}>BOOKING REFERENCE</Text>
          <Text selectable style={styles.referenceValue}>
            {bookingReference}
          </Text>
        </View>
      ) : null}

      <View style={styles.statusCard}>
        <View style={styles.iconCircle}>
          <Text style={styles.icon}>!</Text>
        </View>

        <Text style={styles.statusTitle}>Online payments are not available yet</Text>

        <Text style={styles.statusDescription}>
          Online payment gateway integration is still being prepared. No online transaction has been
          started, and no money has been charged through this screen.
        </Text>
      </View>

      <View style={styles.methodsCard}>
        <Text style={styles.sectionTitle}>Available payment methods</Text>

        <View style={styles.methodRow}>
          <Text style={styles.methodIcon}>🏨</Text>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>Pay at Hotel</Text>
            <Text style={styles.methodDescription}>
              Pay directly at the hotel. Your payment remains pending until authorized hotel staff
              record it.
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.methodRow}>
          <Text style={styles.methodIcon}>🏦</Text>
          <View style={styles.methodContent}>
            <Text style={styles.methodTitle}>Bank Transfer</Text>
            <Text style={styles.methodDescription}>
              Request verified bank transfer instructions from the hotel before making a transfer.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.securityNotice}>
        <Text style={styles.securityTitle}>Payment safety</Text>
        <Text style={styles.securityDescription}>
          Only use payment instructions returned by the booking platform or confirmed directly by
          the hotel. Never send money to unverified accounts.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={openPaymentOptions}
        style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
      >
        <Text style={styles.primaryButtonText}>View available payment methods</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        style={styles.secondaryButton}
        onPress={() => router.replace('/(tabs)/bookings' as never)}
      >
        <Text style={styles.secondaryButtonText}>Return to my bookings</Text>
      </Pressable>

      <Text style={styles.footer}>Payment completion is confirmed only by the booking server.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingTop: 28,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 22,
  },
  eyebrow: {
    color: '#0F766E',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
  },
  title: {
    color: '#0F172A',
    fontSize: 29,
    fontWeight: '900',
    marginTop: 10,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },
  referenceCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
    padding: 16,
    marginBottom: 20,
  },
  referenceLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  referenceValue: {
    color: '#0F172A',
    fontSize: 17,
    fontWeight: '900',
    marginTop: 7,
  },
  statusCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 17,
    padding: 20,
    alignItems: 'center',
    marginBottom: 22,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  icon: {
    color: '#92400E',
    fontSize: 29,
    fontWeight: '900',
  },
  statusTitle: {
    color: '#78350F',
    fontSize: 18,
    fontWeight: '900',
    textAlign: 'center',
  },
  statusDescription: {
    color: '#92400E',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
  },
  methodsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 18,
  },
  sectionTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '900',
    marginBottom: 18,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },
  methodIcon: {
    fontSize: 25,
  },
  methodContent: {
    flex: 1,
  },
  methodTitle: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '900',
  },
  methodDescription: {
    color: '#64748B',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 17,
  },
  securityNotice: {
    backgroundColor: '#F0FDFA',
    borderRadius: 13,
    padding: 16,
    marginBottom: 20,
  },
  securityTitle: {
    color: '#115E59',
    fontSize: 13,
    fontWeight: '900',
  },
  securityDescription: {
    color: '#475569',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  pressed: {
    opacity: 0.8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },
  secondaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  secondaryButtonText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    color: '#94A3B8',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 18,
  },
});
