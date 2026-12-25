export interface Notification {
  id: number;
  title: string;
  message: string;
  type: string;
  relatedEntityId?: number | null;
  isRead: boolean;
  createdAt: string;
}

export interface CouponNotificationDetails {
  code: string;
  description: string | null;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  startDate: string;
  endDate: string;
  active: boolean;
  usageLimit: number | null;
  usedCount: number;
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
}
