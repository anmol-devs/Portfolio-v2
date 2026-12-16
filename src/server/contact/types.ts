export type ContactInquiryType = "direct_contact" | "book_call";

export type ContactMessageAdminData = {
  id: string;
  type: ContactInquiryType;
  name: string;
  email: string;
  subject: string;
  message: string;
  booking?: {
    date: string;
    time: string;
    timezone: string;
  };
  isRead: boolean;
  repliedAt?: string;
  notificationStatus: "pending" | "sent" | "failed";
  notificationError?: string;
  createdAt: string;
};
