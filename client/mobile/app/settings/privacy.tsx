import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { useAppLanguage } from '../../src/hooks/useAppLanguage';

const COLORS = {
  primary: '#174B3A',
  primaryLight: '#E9F1ED',
  background: '#F5F7F5',
  surface: '#FFFFFF',
  text: '#1D2924',
  muted: '#758078',
  border: '#E5EAE6',
  success: '#24835B',
  gold: '#C49A45',
};

export default function PrivacySettingsScreen() {
  const router = useRouter();
  const { language } = useAppLanguage();
  const [expanded, setExpanded] = useState<string | null>(null);

  const am = language === 'am';

  const sections = [
    {
      id: 'authentication',
      icon: 'shield-checkmark-outline' as const,
      title: am ? 'የመለያ ደህንነት' : 'Account security',
      description: am
        ? 'የመለያዎ መግቢያ መረጃ በመሣሪያዎ ላይ በተለየ የማከማቻ ዘዴ ይጠበቃል።'
        : 'Authentication tokens are stored using the platform storage mechanism: SecureStore on supported mobile devices and browser local storage on web.',
      detail: am
        ? 'የይለፍ ቃልዎን ከሌሎች ጋር አያጋሩ። በጋራ የሚጠቀሙት መሣሪያ ላይ ከመለያዎ ይውጡ።'
        : 'Never share your password. Sign out when using a device that other people can access.',
    },
    {
      id: 'personal',
      icon: 'person-circle-outline' as const,
      title: am ? 'የግል መረጃ' : 'Personal information',
      description: am
        ? 'ለመለያዎ የሚያስፈልጉ የግል መረጃዎች በመለያ ክፍል ውስጥ ይታያሉ።'
        : 'Your account profile contains the personal details associated with your booking account.',
      detail: am
        ? 'የኢሜይልና የስልክ ማረጋገጫ ሁኔታዎን በመለያ ገጽ ላይ ማየት ይችላሉ።'
        : 'You can review your account details and available email or phone verification status from your account screen.',
    },
    {
      id: 'preferences',
      icon: 'options-outline' as const,
      title: am ? 'የመተግበሪያ ምርጫዎች' : 'App preferences',
      description: am
        ? 'እንደ ቋንቋ ያሉ የመተግበሪያ ምርጫዎች በመሣሪያዎ ላይ ይቀመጣሉ።'
        : 'Preferences such as your selected language are saved locally on your device or browser.',
      detail: am
        ? 'የቋንቋ ምርጫዎን ከቋንቋ ቅንብር ገጽ መቀየር ይችላሉ።'
        : 'You can change your language preference at any time from Language Settings.',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.text} />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{am ? 'የመለያ ቅንብሮች' : 'ACCOUNT PREFERENCES'}</Text>
            <Text style={styles.title}>{am ? 'ግላዊነት' : 'Privacy'}</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="lock-closed-outline" size={23} color={COLORS.primary} />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="shield-checkmark" size={35} color="#FFFFFF" />
          </View>

          <Text style={styles.heroTitle}>{am ? 'ግላዊነትዎ አስፈላጊ ነው' : 'Your privacy matters'}</Text>

          <Text style={styles.heroDescription}>
            {am
              ? 'የመለያዎን ደህንነትና የግል መረጃዎን አያያዝ የሚመለከቱ መረጃዎችን እዚህ ያግኙ።'
              : 'Understand how your account credentials and app preferences are handled, and find useful account security actions.'}
          </Text>

          <View style={styles.heroFooter}>
            <Ionicons name="information-circle-outline" size={17} color="#E6F2EA" />
            <Text style={styles.heroFooterText}>
              {am ? 'የደህንነት መረጃ' : 'Privacy and security information'}
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>
            {am ? 'የመረጃ አያያዝ' : 'How your information is handled'}
          </Text>
          <Text style={styles.sectionSubtitle}>
            {am ? 'ለማንበብ እያንዳንዱን ክፍል ይክፈቱ' : 'Tap a section to learn more'}
          </Text>
        </View>

        <View style={styles.informationList}>
          {sections.map((section) => {
            const isOpen = expanded === section.id;

            return (
              <View key={section.id} style={styles.informationCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  onPress={() => setExpanded(isOpen ? null : section.id)}
                  style={({ pressed }) => [styles.informationHeader, pressed && styles.pressed]}
                >
                  <View style={styles.informationIcon}>
                    <Ionicons name={section.icon} size={23} color={COLORS.primary} />
                  </View>

                  <View style={styles.informationText}>
                    <Text style={styles.informationTitle}>{section.title}</Text>
                    <Text style={styles.informationDescription}>{section.description}</Text>
                  </View>

                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={19}
                    color={COLORS.muted}
                  />
                </Pressable>

                {isOpen && (
                  <View style={styles.expandedContent}>
                    <View style={styles.expandedDivider} />
                    <Text style={styles.expandedText}>{section.detail}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{am ? 'የደህንነት እርምጃዎች' : 'Security actions'}</Text>
          <Text style={styles.sectionSubtitle}>
            {am ? 'የመለያዎን ቅንብሮች ያስተዳድሩ' : 'Manage your account'}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <View style={styles.actionIcon}>
            <Ionicons name="person-outline" size={22} color={COLORS.primary} />
          </View>
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>{am ? 'የመለያ መረጃ' : 'Account information'}</Text>
            <Text style={styles.actionDescription}>
              {am ? 'የመለያዎንና የማረጋገጫ ሁኔታዎን ይመልከቱ።' : 'Review your account and verification status.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
          onPress={() => router.push('/settings/language')}
        >
          <View style={styles.actionIcon}>
            <Ionicons name="language-outline" size={22} color={COLORS.primary} />
          </View>
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>{am ? 'የቋንቋ ቅንብር' : 'Language preferences'}</Text>
            <Text style={styles.actionDescription}>
              {am ? 'የሚመርጡትን የመተግበሪያ ቋንቋ ይቀይሩ።' : 'Choose your preferred app language.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
          onPress={() => router.push('/settings/notifications')}
        >
          <View style={styles.actionIcon}>
            <Ionicons name="notifications-outline" size={22} color={COLORS.primary} />
          </View>
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>
              {am ? 'የማሳወቂያ ቅንብሮች' : 'Notification preferences'}
            </Text>
            <Text style={styles.actionDescription}>
              {am ? 'የማሳወቂያ ዝማኔዎችንና አቅርቦትን ይመልከቱ።' : 'Review notification updates and delivery information.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}
          onPress={() => router.push('/support')}
        >
          <View style={styles.actionIcon}>
            <Ionicons name="chatbubbles-outline" size={22} color={COLORS.primary} />
          </View>
          <View style={styles.actionText}>
            <Text style={styles.actionTitle}>
              {am ? 'የግላዊነት ድጋፍ' : 'Privacy support'}
            </Text>
            <Text style={styles.actionDescription}>
              {am
                ? 'ስለ ግላዊነት፣ የግል መረጃ ወይም መለያዎ ጥያቄ ያቅርቡ።'
                : 'Contact support about privacy, personal data or your account.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </Pressable>

        <View style={styles.noticeCard}>
          <Ionicons name="alert-circle-outline" size={22} color={COLORS.gold} />
          <View style={styles.noticeText}>
            <Text style={styles.noticeTitle}>{am ? 'ጠቃሚ ማስታወሻ' : 'Important note'}</Text>
            <Text style={styles.noticeDescription}>
              {am
                ? 'ይህ ገጽ የግላዊነት መረጃን ይሰጣል። የመረጃ መሰረዝ ወይም የመለያ መዝጋት ጥያቄዎች በአሁኑ ጊዜ እዚህ አልተካተቱም።'
                : 'This screen provides privacy information. Account deletion and personal-data deletion requests are not currently available here.'}
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Ionicons name="lock-closed-outline" size={15} color="#87948C" />
          <Text style={styles.footerText}>
            {am ? 'የመለያ ደህንነትዎን ይጠብቁ' : 'Keep your account credentials private'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 44,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 24,
  },
  backButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: COLORS.success,
    marginBottom: 4,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.text,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 25,
    padding: 24,
    marginBottom: 30,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.17,
    shadowRadius: 15,
    elevation: 6,
  },
  heroIcon: {
    width: 59,
    height: 59,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 9,
  },
  heroDescription: {
    color: '#E3EFE8',
    fontSize: 13,
    lineHeight: 21,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 19,
  },
  heroFooterText: {
    color: '#E3EFE8',
    fontSize: 11,
    fontWeight: '700',
  },
  sectionHeading: {
    marginBottom: 14,
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },
  informationList: {
    gap: 12,
    marginBottom: 27,
  },
  informationCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: '#1D2924',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.055,
    shadowRadius: 9,
    elevation: 2,
  },
  informationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 12,
  },
  informationIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  informationText: {
    flex: 1,
  },
  informationTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 5,
  },
  informationDescription: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 17,
  },
  expandedContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  expandedDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  expandedText: {
    color: '#53645A',
    fontSize: 12,
    lineHeight: 20,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 19,
    padding: 16,
    gap: 13,
    marginBottom: 12,
    shadowColor: '#1D2924',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  actionDescription: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 17,
    marginTop: 4,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FBF6E9',
    borderRadius: 19,
    padding: 18,
    gap: 12,
    marginTop: 18,
  },
  noticeText: {
    flex: 1,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#725522',
    marginBottom: 5,
  },
  noticeDescription: {
    fontSize: 11,
    color: '#796B4F',
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 24,
  },
  footerText: {
    color: '#87948C',
    fontSize: 10,
  },
  pressed: {
    opacity: 0.75,
  },
});
