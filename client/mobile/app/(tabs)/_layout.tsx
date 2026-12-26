import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';

const COLORS = {
  primary: '#176B52',
  muted: '#89958F',
  background: '#FFFFFF',
  border: '#E8EEEA',
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useAppLanguage();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarShowLabel: true,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 3,
        },
        tabBarStyle: {
          height: 62 + Math.max(insets.bottom, 8),
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: COLORS.background,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          elevation: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('common.navigation.home'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={focused ? '#0F766E' : '#94A3B8'} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: t('common.navigation.explore'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'search' : 'search-outline'} size={size} color={focused ? '#0F766E' : '#94A3B8'} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: t('common.navigation.favorites'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'heart' : 'heart-outline'} size={size} color={focused ? '#0F766E' : '#94A3B8'} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: t('common.navigation.bookings'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'calendar' : 'calendar-outline'} size={size} color={focused ? '#0F766E' : '#94A3B8'} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('common.navigation.account'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={focused ? '#0F766E' : '#94A3B8'} />
          ),
        }}
      />
    </Tabs>
  );
}
