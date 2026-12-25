import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppLanguage } from '../../hooks/useAppLanguage';

const COLORS = {
  primary: '#176B52',
  muted: '#89958F',
  white: '#FFFFFF',
  border: '#E8EEEA',
};

const TABS = [
  { label: 'Home', translationKey: 'common.navigation.home', route: '/', icon: 'home-outline', activeIcon: 'home' },
  { label: 'Explore', translationKey: 'common.navigation.explore', route: '/explore', icon: 'search-outline', activeIcon: 'search' },
  { label: 'Favorites', translationKey: 'common.navigation.favorites', route: '/favorites', icon: 'heart-outline', activeIcon: 'heart' },
  { label: 'Bookings', translationKey: 'common.navigation.bookings', route: '/my-bookings', icon: 'calendar-outline', activeIcon: 'calendar' },
  { label: 'Account', translationKey: 'common.navigation.account', route: '/account', icon: 'person-outline', activeIcon: 'person' },
] as const;

export default function BottomTabBar() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useAppLanguage();

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {TABS.map((tab) => {
        const active =
          tab.route === '/'
            ? pathname === '/'
            : pathname === tab.route || pathname.startsWith(`${tab.route}/`);

        return (
          <Pressable
            key={tab.route}
            accessibilityRole="tab"
            accessibilityLabel={t(tab.translationKey)}
            accessibilityHint="Opens this navigation section."
            accessibilityState={{ selected: active }}
            onPress={() => router.replace(tab.route as never)}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View style={[styles.iconContainer, active && styles.activeIconContainer]}>
              <Ionicons
                name={(active ? tab.activeIcon : tab.icon) as never}
                size={22}
                color={active ? COLORS.primary : COLORS.muted}
              />
            </View>
            <Text style={[styles.label, active && styles.activeLabel]}>{t(tab.translationKey)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 9,
    paddingHorizontal: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 3,
  },
  pressed: {
    opacity: 0.7,
  },
  iconContainer: {
    width: 42,
    height: 29,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconContainer: {
    backgroundColor: '#E8F3EE',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },
  activeLabel: {
    color: COLORS.primary,
    fontWeight: '800',
  },
});
