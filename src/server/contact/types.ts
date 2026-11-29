export type ContactMessageAdminData = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  repliedAt?: string;
  notificationStatus: "pending" | "sent" | "failed";
  notificationError?: string;
  createdAt: string;
};
