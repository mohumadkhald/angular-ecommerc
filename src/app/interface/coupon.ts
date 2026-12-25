export interface Coupon {
  id: number;
  code: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  usageLimit: number | null;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  showOnBanner?: boolean;
}

export interface CouponRequest {
  code: string;
  description?: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  usageLimit?: number | null;
  startDate: string;
  endDate: string;
  showOnBanner?: boolean;
}

export interface CouponValidation {
  isValid: boolean;
  message: string;
  minOrderAmount?: number | null;
  maxDiscountAmount?: number | null;
  discountAmount: number;
  finalTotal: number;
}
