import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useNotifications } from '../../src/features/notifications/notifications.hooks';
import { useAppLanguage } from '../../src/hooks/useAppLanguage';

const FILTERS = ["all", "unread", "read"] as const;

const COLORS = {
  primary: '#174B3A',
  primaryLight: '#E9F1ED',
  background: '#F5F7F5',
  surface: '#FFFFFF',
  text: '#1D2924',
  muted: '#758078',
  border: '#E5EAE6',
  gold: '#C49A45',
  unread: '#F0F6F2',
  danger: '#B54747',
};

function getNotificationIcon(type: string): keyof typeof Ionicons.glyphMap {
  const value = type.toLowerCase();

  if (value.includes("booking") || value.includes("reservation")) return "calendar-outline";
  if (value.includes("payment") || value.includes("refund")) return "card-outline";
  if (value.includes("security") || value.includes("password")) return "shield-checkmark-outline";
  if (value.includes("account") || value.includes("profile")) return "person-circle-outline";

  return "notifications-outline";
}

function getNotificationCategory(type: string): string {
  const value = type.toLowerCase();
  if (value.includes("booking") || value.includes("reservation")) return "booking";
  if (value.includes("payment") || value.includes("refund")) return "payment";
  if (value.includes("security") || value.includes("password")) return "security";
  if (value.includes("account") || value.includes("profile")) return "account";
  return "general";
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { t } = useAppLanguage();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const {
    notifications,
    unreadCount,
    loading,
    refreshing,
    error,
    loadNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const filterCounts = {
    all: notifications.length,
    unread: notifications.filter((item) => !item.readAt).length,
    read: notifications.filter((item) => Boolean(item.readAt)).length,
  };

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "unread") return !item.readAt;
    if (filter === "read") return Boolean(item.readAt);
    return true;
  });

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications]),
  );

  const handleNotificationPress = async (id: string, readAt: string | null) => {
    if (!readAt) {
      await markAsRead(id);
    }
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead();
  };

  const formatDate = (value: string) => {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return date.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  const renderNotification = ({ item }: { item: (typeof notifications)[number] }) => {
    const isUnread = !item.readAt;

    return (
      <TouchableOpacity
        style={[styles.notificationCard, isUnread && styles.unreadCard]}
        activeOpacity={0.8}
        onPress={() => handleNotificationPress(item.id, item.readAt)}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}. ${item.body}`}
      >
        <View style={styles.notificationTop}>
          <View style={styles.notificationHeading}>
            <View style={styles.iconCircle}>
              <Ionicons
                name={getNotificationIcon(item.type)}
                size={22}
                color={COLORS.primary}
              />
            </View>

            <View style={styles.titleContainer}>
              <Text style={styles.notificationTitle}>{item.title}</Text>
              <Text style={styles.notificationDate}>{formatDate(item.createdAt)}</Text>
              <Text style={styles.notificationType}>{t('notifications.types.' + getNotificationCategory(item.type))}</Text>
            </View>
          </View>

          {isUnread && <View style={styles.unreadDot} />}
        </View>

        <Text style={styles.notificationBody}>{item.body}</Text>

        {isUnread && <Text style={styles.unreadLabel}>{t('notifications.unread')}</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={filteredNotifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadNotifications(true)}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <TouchableOpacity
                onPress={() => router.back()}
                style={styles.backButton}
                accessibilityLabel={t('notifications.back')}
              >
                <Ionicons name="arrow-back" size={21} color={COLORS.primary} />
              </TouchableOpacity>

              <View style={styles.headerText}>
                <Text style={styles.eyebrow}>{t('notifications.eyebrow')}</Text>
                <Text style={styles.heading}>{t('notifications.title')}</Text>
                <Text style={styles.subtitle}>{t('notifications.subtitle')}</Text>
              </View>
            </View>

            <View style={styles.summaryRow}>
              <View>
                <Text style={styles.summaryNumber}>{notifications.length}</Text>
                <Text style={styles.summaryLabel}>{t('notifications.total')}</Text>
              </View>

              <View>
                <Text style={styles.summaryNumber}>{unreadCount}</Text>
                <Text style={styles.summaryLabel}>{t('notifications.unreadCount')}</Text>
              </View>

              {unreadCount > 0 && (
                <TouchableOpacity
                  style={styles.markAllButton}
                  onPress={handleMarkAllRead}
                  activeOpacity={0.8}
                >
                  <Text style={styles.markAllText}>{t('notifications.markAllRead')}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.filterRow}>
              {FILTERS.map((option) => {
                const selected = filter === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[styles.filterButton, selected && styles.filterButtonActive]}
                    onPress={() => setFilter(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.filterText, selected && styles.filterTextActive]}>
                      {t("notifications.filters." + option)} ({filterCounts[option]})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {error ? (
              <View style={styles.errorCard}>
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={() => loadNotifications()}>
                  <Text style={styles.retryText}>{t('notifications.retry')}</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {loading && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>{t('notifications.loading')}</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="notifications-off-outline" size={38} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>{notifications.length > 0 ? t("notifications.noFiltered") : t("notifications.emptyTitle")}</Text>
              <Text style={styles.emptyDescription}>{notifications.length > 0 ? t("notifications.noFilteredDescription") : t("notifications.emptyDescription")}</Text>
            </View>
          ) : undefined
        }
        ListFooterComponent={<View style={styles.footerSpace} />}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 30,
    paddingBottom: 135,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 30,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  backText: {
    fontSize: 30,
    lineHeight: 34,
    color: COLORS.primary,
  },
  headerText: {
    flex: 1,
  },
  eyebrow: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  heading: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 5,
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 5,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 22,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 26,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  summaryNumber: {
    color: COLORS.primary,
    fontSize: 24,
    fontWeight: '800',
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  markAllButton: {
    marginLeft: 'auto',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 13,
  },
  markAllText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  notificationCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 13,
    elevation: 2,
  },
  unreadCard: {
    backgroundColor: COLORS.unread,
    borderColor: '#C9DED0',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  notificationTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  notificationHeading: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconText: {
    fontSize: 23,
    color: COLORS.primary,
  },
  titleContainer: {
    flex: 1,
  },
  notificationTitle: {
    color: COLORS.text,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '800',
  },
  notificationDate: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 6,
  },
  notificationType: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignSelf: 'flex-start',
    overflow: 'hidden',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  unreadDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.gold,
    marginTop: 5,
    marginLeft: 8,
  },
  notificationBody: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 22,
    marginTop: 16,
    lineHeight: 22,
  },
  unreadLabel: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 13,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 23,
    padding: 38,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 86,
    height: 86,
    borderRadius: 30,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 21,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 9,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 28,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 10,
  },
  errorCard: {
    backgroundColor: '#FCEEEE',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
  },
  retryText: {
    color: COLORS.primary,
    fontWeight: '800',
    fontSize: 12,
    marginTop: 8,
  },
  filterRow: {
    flexDirection: "row",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 16,
    padding: 5,
    marginBottom: 20,
    gap: 6,
  },
  filterButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    borderRadius: 12,
  },
  filterButtonActive: {
    backgroundColor: COLORS.surface,
    elevation: 2,
  },
  filterText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  filterTextActive: {
    color: COLORS.primary,
  },
  footerSpace: {
    height: 36,
  },
});
