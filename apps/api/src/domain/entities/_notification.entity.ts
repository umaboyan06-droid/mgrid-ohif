export interface NotificationEntity {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  metadata: unknown;
  createdAt: Date;
  updatedAt: Date;
}
