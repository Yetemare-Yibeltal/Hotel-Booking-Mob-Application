import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';

export default function NotificationSettingsScreen() {
  const { language } = useAppLanguage();
  const isAm = language === 'am';

  const content = {
    title: isAm ? 'የማሳወቂያ ቅንብሮች' : 'Notification settings',
    subtitle: isAm ? 'የመተግበሪያዎን ማሳወቂያዎች ያስተዳድሩ።' : 'Understand and manage your app notifications.',
    inbox: isAm ? 'የማሳወቂያ ሳጥን' : 'Notification inbox',
    inboxDescription: isAm ? 'የተቀበሏቸውን ማሳወቂያዎች ይመልከቱ።' : 'View updates received in your account.',
    openInbox: isAm ? 'ማሳወቂያዎችን ይክፈቱ' : 'Open notifications',
    booking: isAm ? 'የቦታ ማስያዣ ዝማኔዎች' : 'Booking updates',
    bookingDescription: isAm
      ? 'ከቦታ ማስያዣዎችዎ ጋር የተያያዙ ዝማኔዎችን ይከታተሉ።'
      : 'Stay informed about updates related to your bookings.',
    account: isAm ? 'የመለያ ዝማኔዎች' : 'Account updates',
    accountDescription: isAm
      ? 'ከመለያዎ ጋር የተያያዙ መረጃዎችን ይመልከቱ።'
      : 'Review important information related to your account.',
    delivery: isAm ? 'የማሳወቂያ አቅርቦት' : 'Notification delivery',
    deliveryDescription: isAm
      ? 'በአሁኑ ጊዜ ማሳወቂያዎች በመተግበሪያው ውስጥ ይታያሉ።'
      : 'Notifications are currently available inside the app.',
    pushTitle: isAm ? 'የስልክ ማሳወቂያዎች' : 'Device notifications',
    pushDescription: isAm
      ? 'የስልክ ማሳወቂያ ፈቃድ እና የPush ማሳወቂያ ምዝገባ ገና አልተዋቀሩም።'
      : 'Push notification registration and device permission controls are not configured yet.',
    privacy: isAm ? 'ግላዊነት' : 'Privacy',
    privacyDescription: isAm
      ? 'ስለ የመለያዎ እና የውሂብዎ ጥበቃ የበለጠ ይወቁ።'
      : 'Learn more about how your account information is protected.',
    support: isAm ? 'የድጋፍ ትኬቶች' : 'Support tickets',
    supportDescription: isAm
      ? 'የማሳወቂያ ችግሮችን ለድጋፍ ቡድኑ ያሳውቁ።'
      : 'Contact our support team about notification problems.',
    back: isAm ? 'ወደ ቅንብሮች ተመለስ' : 'Back to settings',
  };

  const InfoCard = ({
    icon,
    color,
    title,
    description,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    title: string;
    description: string;
  }) => (
    <View style={styles.infoCard}>
      <View style={[styles.iconBox, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardDescription}>{description}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color="#24324A" />
          <Text style={styles.backText}>{content.back}</Text>
        </Pressable>

        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="notifications" size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>{content.title}</Text>
          <Text style={styles.heroSubtitle}>{content.subtitle}</Text>
        </View>

        <Text style={styles.sectionTitle}>{isAm ? 'ማሳወቂያዎች' : 'YOUR NOTIFICATIONS'}</Text>

        <Pressable style={styles.inboxCard} onPress={() => router.push('/notifications')}>
          <View style={styles.inboxIcon}>
            <Ionicons name="mail-unread-outline" size={25} color="#FFFFFF" />
          </View>
          <View style={styles.inboxContent}>
            <Text style={styles.inboxTitle}>{content.inbox}</Text>
            <Text style={styles.inboxDescription}>{content.inboxDescription}</Text>
            <Text style={styles.openInbox}>{content.openInbox}</Text>
          </View>
          <Ionicons name="chevron-forward" size={21} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.sectionTitle}>
          {isAm ? 'ምን ዓይነት ዝማኔዎች ይጠብቃሉ?' : 'AVAILABLE UPDATE TYPES'}
        </Text>

        <InfoCard
          icon="calendar-outline"
          color="#3478F6"
          title={content.booking}
          description={content.bookingDescription}
        />

        <InfoCard
          icon="person-circle-outline"
          color="#8B5CF6"
          title={content.account}
          description={content.accountDescription}
        />

        <Text style={styles.sectionTitle}>{isAm ? 'የማሳወቂያ መላኪያ' : 'DELIVERY INFORMATION'}</Text>

        <InfoCard
          icon="phone-portrait-outline"
          color="#159B78"
          title={content.delivery}
          description={content.deliveryDescription}
        />

        <View style={styles.noticeCard}>
          <View style={styles.noticeHeader}>
            <Ionicons name="information-circle" size={23} color="#B7791F" />
            <Text style={styles.noticeTitle}>{content.pushTitle}</Text>
          </View>
          <Text style={styles.noticeDescription}>{content.pushDescription}</Text>
        </View>

        <Pressable style={styles.privacyCard} onPress={() => router.push('/support')}>
          <Ionicons name="chatbubbles-outline" size={23} color="#3478F6" />
          <View style={styles.privacyContent}>
            <Text style={styles.cardTitle}>{content.support}</Text>
            <Text style={styles.cardDescription}>{content.supportDescription}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </Pressable>

        <Pressable style={styles.privacyCard} onPress={() => router.push('/settings/privacy')}>
          <Ionicons name="shield-checkmark-outline" size={23} color="#159B78" />
          <View style={styles.privacyContent}>
            <Text style={styles.cardTitle}>{content.privacy}</Text>
            <Text style={styles.cardDescription}>{content.privacyDescription}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F7F8FC',
  },
  container: {
    padding: 20,
    paddingTop: 14,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 22,
  },
  backText: {
    color: '#24324A',
    fontSize: 14,
    fontWeight: '600',
  },
  hero: {
    backgroundColor: '#243B70',
    borderRadius: 22,
    padding: 23,
    marginBottom: 28,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 17,
    backgroundColor: '#FFFFFF25',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    marginBottom: 8,
  },
  heroSubtitle: {
    color: '#DCE6FA',
    fontSize: 14,
    lineHeight: 21,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 13,
    marginTop: 7,
  },
  inboxCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3478F6',
    borderRadius: 19,
    padding: 17,
    marginBottom: 27,
  },
  inboxIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#FFFFFF25',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inboxContent: {
    flex: 1,
    marginHorizontal: 13,
  },
  inboxTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 5,
  },
  inboxDescription: {
    color: '#EAF1FF',
    fontSize: 12,
    lineHeight: 18,
  },
  openInbox: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 9,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 16,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: '#E9EDF4',
  },
  iconBox: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
    marginLeft: 13,
  },
  cardTitle: {
    color: '#24324A',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },
  cardDescription: {
    color: '#718096',
    fontSize: 12,
    lineHeight: 19,
  },
  noticeCard: {
    backgroundColor: '#FFF8E8',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#F5E5BD',
    padding: 17,
    marginBottom: 14,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 9,
  },
  noticeTitle: {
    color: '#805A17',
    fontSize: 14,
    fontWeight: '800',
  },
  noticeDescription: {
    color: '#806B45',
    fontSize: 12,
    lineHeight: 20,
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#E9EDF4',
    padding: 16,
    gap: 12,
  },
  privacyContent: {
    flex: 1,
  },
});
