import { apiRequest } from '../../services/apiClient';
import type {
  AppNotification,
  NotificationsResponse,
  UnreadCountResponse,
  MarkAllNotificationsReadResponse,
} from './notifications.types';

export async function fetchNotifications(): Promise<NotificationsResponse> {
  return apiRequest<NotificationsResponse>('/notifications', {}, true);
}

export async function fetchUnreadNotificationCount(): Promise<UnreadCountResponse> {
  return apiRequest<UnreadCountResponse>('/notifications/unread-count', {}, true);
}

export async function markNotificationAsRead(
  notificationId: string,
): Promise<AppNotification> {
  return apiRequest<AppNotification>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' },
    true,
  );
}

export async function markAllNotificationsAsRead(): Promise<MarkAllNotificationsReadResponse> {
  return apiRequest<MarkAllNotificationsReadResponse>(
    '/notifications/read-all',
    { method: 'PATCH' },
    true,
  );
}