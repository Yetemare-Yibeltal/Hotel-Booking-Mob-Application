export type AppNotification = {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
};

export type NotificationsResponse = {
  items: AppNotification[];
  unreadCount: number;
};

export type UnreadCountResponse = {
  unreadCount: number;
};

export type MarkAllNotificationsReadResponse = {
  success: boolean;
  updatedCount: number;
};
