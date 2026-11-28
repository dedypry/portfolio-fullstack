export interface AdminNotificationItem {
  id: string;
  kind: "comment_pending" | "comment_new" | "message_unread";
  title: string;
  preview: string;
  href: string;
  createdAt: string;
}

export interface AdminNotifications {
  actionable: AdminNotificationItem[];
  recent: AdminNotificationItem[];
  counts: {
    pendingComments: number;
    unreadMessages: number;
    actionableTotal: number;
    recentApprovedComments: number;
  };
}

export interface AdminDashboardStats {
  blogs: number;
  publishedBlogs: number;
  experiences: number;
  education: number;
  projects: number;
  skills: number;
  pendingComments: number;
  approvedComments: number;
  unreadMessages: number;
  totalMessages: number;
}
