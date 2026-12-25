export interface TopCustomer {
  userId: number;
  firstName: string;
  lastName: string;
  email: string;
  role: 'USER' | 'SELLER' | 'ADMIN' | 'MANAGER' | 'ADMINISTRATOR';
  completedOrders: number;
  totalSpent: number;
}

export interface RewardsPage<T> {
  content: T[];
  number: number;
  totalPages: number;
  totalElements: number;
}

export interface GiftCouponRequest {
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  endDate: string;
}

export interface GiftCouponResponse {
  couponId: number;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  endDate: string;
}