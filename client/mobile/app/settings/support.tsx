import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';

type HelpItem = {
  question: string;
  answer: string;
  icon: keyof typeof Ionicons.glyphMap;
};

export default function SupportScreen() {
  const router = useRouter();
  const { language } = useAppLanguage();
  const am = language === 'am';
  const [expanded, setExpanded] = useState<number | null>(0);

  const faqs: HelpItem[] = [
    {
      question: am ? 'እንዴት ሆቴል ማስያዝ እችላለሁ?' : 'How do I book a hotel?',
      answer: am
        ? 'ሆቴሎችን ይፈልጉ፣ የሚፈልጉትን ክፍል ይምረጡ፣ የቆይታ ቀኖችን ያስገቡና የማስያዣ ሂደቱን ይከተሉ።'
        : 'Explore available hotels, select a room, enter your stay dates, and follow the booking and confirmation steps.',
      icon: 'bed-outline',
    },
    {
      question: am ? 'የማስያዣ ሁኔታዬን የት አገኛለሁ?' : 'Where can I check my booking status?',
      answer: am
        ? 'ወደ ማስያዣዎች ገጽ ይሂዱ። የማስያዣ ዝርዝሮችንና የአሁኑን ሁኔታ እዚያ ያያሉ።'
        : 'Open the Bookings tab to review your reservations, booking references, and current statuses.',
      icon: 'calendar-outline',
    },
    {
      question: am ? 'ክፍያዬን እንዴት አረጋግጣለሁ?' : 'How can I verify my payment?',
      answer: am
        ? 'የክፍያ መመሪያዎችን ከማስያዣዎ ይመልከቱ። ክፍያ ከፈጸሙ በኋላ የክፍያ ማስረጃዎን ያስቀምጡ። ማረጋገጫ ካልታየ ሆቴሉን ያነጋግሩ።'
        : 'Review the payment instructions attached to your booking. Keep your payment receipt and contact the hotel if your payment status is not updated.',
      icon: 'card-outline',
    },
    {
      question: am ? 'የመለያ መረጃዬን እንዴት አዘምናለሁ?' : 'How do I update my account?',
      answer: am
        ? 'ወደ መገለጫ ገጽ ይሂዱና መገለጫን አርትዕ የሚለውን ይጫኑ።'
        : 'Open your Profile and select Edit Profile to update your name and preferred language.',
      icon: 'person-outline',
    },
    {
      question: am
        ? 'የማስያዣ ማረጋገጫ ካልደረሰኝ ምን ላድርግ?'
        : 'What if I do not receive a booking confirmation?',
      answer: am
        ? 'የማስያዣዎን ሁኔታ በማስያዣዎች ገጽ ይመልከቱ። ችግሩ ከቀጠለ የማስያዣ ማጣቀሻ ቁጥርዎን ይዘው ሆቴሉን ያነጋግሩ።'
        : 'Check your reservation in the Bookings tab first. If the issue continues, contact the hotel with your booking reference.',
      icon: 'mail-outline',
    },
  ];

  const quickLinks = [
    {
      title: am ? 'ማስያዣዎቼ' : 'My bookings',
      description: am ? 'የማስያዣ ሁኔታን ይመልከቱ' : 'Review your reservations',
      icon: 'calendar-outline' as const,
      route: '/(tabs)/bookings',
      color: '#147D55',
      background: '#E8F4EC',
    },
    {
      title: am ? 'መገለጫዬ' : 'My profile',
      description: am ? 'የመለያ መረጃን ያስተዳድሩ' : 'Manage your account information',
      icon: 'person-outline' as const,
      route: '/(tabs)/profile',
      color: '#8056A8',
      background: '#F1EAF8',
    },
    {
      title: am ? 'የድጋፍ ትኬቶች' : 'Support tickets',
      description: am ? 'የእገዛ ጥያቄዎችዎን ይከታተሉ' : 'Create and track your support requests',
      icon: 'chatbubbles-outline' as const,
      route: '/support',
      color: '#2874A6',
      background: '#E8F1F8',
    },
    {
      title: am ? 'ማሳወቂያዎች' : 'Notifications',
      description: am ? 'የቅርብ ጊዜ ዝማኔዎችን ይመልከቱ' : 'View recent updates',
      icon: 'notifications-outline' as const,
      route: '/notifications',
      color: '#B7791F',
      background: '#FBF2DF',
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={am ? 'ተመለስ' : 'Go back'}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={22} color="#17251F" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>{am ? 'እኛ ለመርዳት ዝግጁ ነን' : 'WE ARE HERE TO HELP'}</Text>
            <Text style={styles.title}>{am ? 'እገዛና ድጋፍ' : 'Help & Support'}</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="headset-outline" size={24} color="#147D55" />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="chatbubbles-outline" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>
            {am ? 'እንዴት ልንርዳዎት እንችላለን?' : 'How can we help you?'}
          </Text>
          <Text style={styles.heroDescription}>
            {am
              ? 'ስለ ሆቴል ማስያዣ፣ ክፍያና መለያዎ ጠቃሚ መረጃዎችን ከዚህ ያግኙ።'
              : 'Find helpful information about hotel bookings, payments, and your account.'}
          </Text>
          <View style={styles.heroFooter}>
            <Ionicons name="information-circle-outline" size={17} color="#D6EADF" />
            <Text style={styles.heroFooterText}>
              {am ? 'የእገዛ መመሪያዎችና ተዛማጅ ገጾች' : 'Guides and useful app shortcuts'}
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>{am ? 'በፍጥነት ይድረሱ' : 'QUICK ACCESS'}</Text>
            <Text style={styles.sectionSubtitle}>
              {am ? 'ተዛማጅ ገጾችን ይክፈቱ' : 'Go directly to a useful section'}
            </Text>
          </View>
          <Ionicons name="apps-outline" size={21} color="#147D55" />
        </View>

        <View style={styles.quickLinks}>
          {quickLinks.map((item, index) => (
            <Pressable
              key={item.route}
              accessibilityRole="button"
              onPress={() => router.push(item.route as never)}
              style={({ pressed }) => [
                styles.quickLink,
                index !== quickLinks.length - 1 && styles.quickLinkBorder,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.quickIcon, { backgroundColor: item.background }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={styles.quickContent}>
                <Text style={styles.quickTitle}>{item.title}</Text>
                <Text style={styles.quickDescription}>{item.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={19} color="#A0AAA3" />
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>
              {am ? 'ተደጋጋሚ ጥያቄዎች' : 'FREQUENTLY ASKED QUESTIONS'}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {am ? 'ለተለመዱ ጥያቄዎች መልሶች' : 'Answers to common questions'}
            </Text>
          </View>
          <Ionicons name="help-circle-outline" size={22} color="#147D55" />
        </View>

        <View style={styles.faqCard}>
          {faqs.map((item, index) => {
            const isOpen = expanded === index;

            return (
              <View key={item.question}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  onPress={() => setExpanded(isOpen ? null : index)}
                  style={({ pressed }) => [styles.faqQuestion, pressed && styles.pressed]}
                >
                  <View style={styles.faqIcon}>
                    <Ionicons name={item.icon} size={19} color="#147D55" />
                  </View>
                  <Text style={styles.questionText}>{item.question}</Text>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={19}
                    color="#758078"
                  />
                </Pressable>

                {isOpen && (
                  <View style={styles.answerContainer}>
                    <Text style={styles.answerText}>{item.answer}</Text>
                  </View>
                )}

                {index < faqs.length - 1 && <View style={styles.divider} />}
              </View>
            );
          })}
        </View>

        <View style={styles.contactCard}>
          <View style={styles.contactIcon}>
            <Ionicons name="call-outline" size={25} color="#147D55" />
          </View>
          <Text style={styles.contactTitle}>{am ? 'ከሆቴሉ ጋር ይገናኙ' : 'Need more assistance?'}</Text>
          <Text style={styles.contactDescription}>
            {am
              ? 'ስለ ማስያዣዎ፣ ክፍያዎ ወይም የቆይታዎ ዝርዝር ለመጠየቅ ከተያዘው ሆቴል ጋር ይገናኙ።'
              : 'For reservation-specific questions, payment verification, or stay arrangements, use the contact details provided by your booked hotel.'}
          </Text>
          <View style={styles.contactTip}>
            <Ionicons name="document-text-outline" size={18} color="#8A6728" />
            <Text style={styles.contactTipText}>
              {am
                ? 'ሲያነጋግሩ የማስያዣ ማጣቀሻ ቁጥርዎን ያዘጋጁ።'
                : 'Keep your booking reference ready when requesting assistance.'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/(tabs)/bookings' as never)}
            style={({ pressed }) => [styles.contactButton, pressed && styles.pressed]}
          >
            <Text style={styles.contactButtonText}>
              {am ? 'ማስያዣዎቼን ይመልከቱ' : 'View my bookings'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Ionicons name="shield-checkmark-outline" size={17} color="#758078" />
          <Text style={styles.footerText}>
            {am
              ? 'የግል መረጃዎን ለድጋፍ ሲያነጋግሩ በጥንቃቄ ይጠብቁ።'
              : 'Never share your password or sensitive account credentials when requesting support.'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7F5',
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 38,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    marginBottom: 23,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5EAE6',
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: '#147D55',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#17251F',
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: '#E8F4EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: '#174B3A',
    borderRadius: 25,
    padding: 22,
    marginBottom: 28,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF24',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 9,
  },
  heroDescription: {
    color: '#D6EADF',
    fontSize: 13,
    lineHeight: 21,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 19,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF24',
  },
  heroFooterText: {
    color: '#D6EADF',
    fontSize: 11,
    fontWeight: '600',
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    marginTop: 3,
  },
  sectionTitle: {
    color: '#526159',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  sectionSubtitle: {
    color: '#89948D',
    fontSize: 11,
    marginTop: 4,
  },
  quickLinks: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    paddingHorizontal: 15,
    marginBottom: 27,
    borderWidth: 1,
    borderColor: '#E5EAE6',
  },
  quickLink: {
    minHeight: 75,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  quickLinkBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#EDF0ED',
  },
  quickIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickContent: {
    flex: 1,
  },
  quickTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#26352D',
  },
  quickDescription: {
    color: '#89948D',
    fontSize: 11,
    marginTop: 4,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E5EAE6',
    marginBottom: 26,
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 17,
    minHeight: 62,
  },
  faqIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#E8F4EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionText: {
    flex: 1,
    color: '#26352D',
    fontSize: 12,
    lineHeight: 19,
    fontWeight: '700',
  },
  answerContainer: {
    paddingLeft: 45,
    paddingRight: 8,
    paddingBottom: 17,
  },
  answerText: {
    color: '#68756D',
    fontSize: 12,
    lineHeight: 21,
  },
  divider: {
    height: 1,
    backgroundColor: '#EDF0ED',
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 19,
    borderWidth: 1,
    borderColor: '#E5EAE6',
  },
  contactIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: '#E8F4EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  contactTitle: {
    color: '#26352D',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  contactDescription: {
    color: '#758078',
    fontSize: 12,
    lineHeight: 20,
  },
  contactTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FBF5E9',
    borderRadius: 12,
    padding: 12,
    marginTop: 15,
  },
  contactTipText: {
    flex: 1,
    color: '#80652F',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '600',
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#174B3A',
    borderRadius: 13,
    paddingVertical: 14,
    marginTop: 16,
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginTop: 22,
    paddingHorizontal: 5,
  },
  footerText: {
    flex: 1,
    color: '#89948D',
    fontSize: 10,
    lineHeight: 17,
  },
  pressed: {
    opacity: 0.72,
  },
});