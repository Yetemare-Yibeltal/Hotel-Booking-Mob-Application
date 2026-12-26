import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type SettingItem = {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  color: string;
  background: string;
};

export default function SettingsScreen() {
  const router = useRouter();
  const { language } = useAppLanguage();
  const am = language === 'am';

  const groups: { title: string; items: SettingItem[] }[] = [
    {
      title: am ? 'የመተግበሪያ ምርጫዎች' : 'APP PREFERENCES',
      items: [
        {
          title: am ? 'ቋንቋ' : 'Language',
          description: am ? 'የመተግበሪያውን ቋንቋ ይቀይሩ' : 'Choose English or Amharic',
          icon: 'language-outline',
          route: '/settings/language',
          color: '#147D55',
          background: '#E8F4EC',
        },
        {
          title: am ? 'ማሳወቂያዎች' : 'Notifications',
          description: am ? 'የማሳወቂያ ቅንብሮችንና የሚደርሱ ዝማኔዎችን ያስተዳድሩ' : 'Manage notification settings and view updates',
          icon: 'notifications-outline',
          route: '/settings/notifications',
          color: '#B7791F',
          background: '#FBF2DF',
        },
      ],
    },
    {
      title: am ? 'ደህንነትና ግላዊነት' : 'SECURITY & PRIVACY',
      items: [
        {
          title: am ? 'ግላዊነት' : 'Privacy',
          description: am
            ? 'ስለ የግል መረጃና ደህንነት ይወቁ'
            : 'Understand personal information and security',
          icon: 'shield-checkmark-outline',
          route: '/settings/privacy',
          color: '#3674A5',
          background: '#EAF2FA',
        },
        {
          title: am ? 'የመለያ መረጃ' : 'Account',
          description: am
            ? 'የመለያና የማረጋገጫ ሁኔታዎን ይመልከቱ'
            : 'Manage your profile and verification status',
          icon: 'person-circle-outline',
          route: '/(tabs)/profile',
          color: '#8056A8',
          background: '#F1EAF8',
        },
      ],
    },
    {
      title: am ? 'እገዛና ድጋፍ' : 'HELP & SUPPORT',
      items: [
        {
          title: am ? 'የድጋፍ ትኬቶች' : 'Support tickets',
          description: am ? 'የእገዛ ጥያቄዎችዎን ይፍጠሩና ይከታተሉ' : 'Create and track your support requests',
          icon: 'chatbubbles-outline',
          route: '/support',
          color: '#2874A6',
          background: '#E8F1F8',
        },
        {
          title: am ? 'የድጋፍ ማዕከል' : 'Support center',
          description: am ? 'እርዳታና ድጋፍ ያግኙ' : 'Get assistance with your booking or account',
          icon: 'headset-outline',
          route: '/settings/support',
          color: '#16818A',
          background: '#E5F4F4',
        },
      ],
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
            <Ionicons name="arrow-back" size={22} color="#17251F" />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>
              {am ? 'መተግበሪያውን ያብጁ' : 'PERSONALIZE YOUR EXPERIENCE'}
            </Text>
            <Text style={styles.title}>{am ? 'ቅንብሮች' : 'Settings'}</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="settings-outline" size={24} color="#147D55" />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.heroIcon}>
              <Ionicons name="options-outline" size={29} color="#FFFFFF" />
            </View>
            <View style={styles.heroBadge}>
              <View style={styles.heroDot} />
              <Text style={styles.heroBadgeText}>{am ? 'የግል ቅንብሮች' : 'YOUR PREFERENCES'}</Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>{am ? 'መተግበሪያውን እንደፈለጉ ያድርጉ' : 'Make the app yours'}</Text>

          <Text style={styles.heroDescription}>
            {am
              ? 'የመተግበሪያውን ቋንቋ፣ ግላዊነትና ሌሎች ቅንብሮችን ከዚህ ያስተዳድሩ።'
              : 'Manage your language, privacy, account information, and support options in one place.'}
          </Text>
        </View>

        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>

            <View style={styles.groupCard}>
              {group.items.map((item, index) => (
                <View key={item.route}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(item.route as never)}
                    style={({ pressed }) => [styles.settingItem, pressed && styles.pressed]}
                  >
                    <View style={[styles.itemIcon, { backgroundColor: item.background }]}>
                      <Ionicons name={item.icon} size={23} color={item.color} />
                    </View>

                    <View style={styles.itemContent}>
                      <Text style={styles.itemTitle}>{item.title}</Text>
                      <Text style={styles.itemDescription}>{item.description}</Text>
                    </View>

                    <Ionicons name="chevron-forward" size={19} color="#A0AAA3" />
                  </Pressable>

                  {index < group.items.length - 1 && <View style={styles.itemDivider} />}
                </View>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.footerCard}>
          <View style={styles.footerIcon}>
            <Ionicons name="heart-outline" size={22} color="#147D55" />
          </View>
          <View style={styles.footerContent}>
            <Text style={styles.footerTitle}>
              {am ? 'ምቹ የጉዞ ተሞክሮ' : 'A better booking experience'}
            </Text>
            <Text style={styles.footerDescription}>
              {am
                ? 'ቅንብሮችዎን በማስተካከል መተግበሪያውን ለእርስዎ የበለጠ ምቹ ያድርጉ።'
                : 'Adjust your preferences to make discovering and booking hotels easier.'}
            </Text>
          </View>
        </View>

        <Text style={styles.footerNote}>{am ? 'የመተግበሪያ ቅንብሮች' : 'APP SETTINGS'}</Text>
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
    paddingTop: 16,
    paddingBottom: 44,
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
    letterSpacing: 1.3,
    marginBottom: 4,
  },
  title: {
    fontSize: 27,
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
    marginBottom: 29,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.13)',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 30,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EBC56F',
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 9,
  },
  heroDescription: {
    color: '#E2EEE7',
    fontSize: 13,
    lineHeight: 21,
  },
  group: {
    marginBottom: 24,
  },
  groupTitle: {
    color: '#77857D',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 11,
    marginLeft: 3,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5EAE6',
    overflow: 'hidden',
  },
  settingItem: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 13,
  },
  itemIcon: {
    width: 47,
    height: 47,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    color: '#1D2924',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 5,
  },
  itemDescription: {
    color: '#7B8981',
    fontSize: 11,
    lineHeight: 17,
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#EEF1EE',
    marginLeft: 75,
  },
  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#E9F2EC',
    borderRadius: 19,
    padding: 17,
    marginTop: 2,
  },
  footerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerContent: {
    flex: 1,
  },
  footerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#205A40',
    marginBottom: 5,
  },
  footerDescription: {
    fontSize: 11,
    lineHeight: 18,
    color: '#587565',
  },
  footerNote: {
    color: '#A0AAA3',
    textAlign: 'center',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 24,
  },
  pressed: {
    opacity: 0.68,
    transform: [{ scale: 0.985 }],
  },
});
