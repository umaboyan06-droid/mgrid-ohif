export interface NotificationPayload {
  userId: string;
  type: string;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationPort {
  notify(payload: NotificationPayload): Promise<void>;
}
