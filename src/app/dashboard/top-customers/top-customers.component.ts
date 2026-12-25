import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { CustomerRewardsService } from '../../dashboard-service/customer-rewards.service';
import {
  GiftCouponRequest,
  GiftCouponResponse,
  TopCustomer,
} from '../../interface/top-customer';

@Component({
  selector: 'app-top-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, MatProgressSpinner],
  templateUrl: './top-customers.component.html',
  styleUrl: './top-customers.component.css',
})
export class TopCustomersComponent implements OnInit {
  private readonly pageSizeStorageKey = 'admin.topCustomers.pageSize';

  customers: TopCustomer[] = [];
  currentPage = 0;
  totalPages = 0;
  totalElements = 0;
  pageSize = 20;
  customPageSize = 20;
  readonly pageSizeOptions = [10, 20, 50, 100];
  loading = false;
  loadError = false;
  sendingCoupon = false;
  selectedCustomer: TopCustomer | null = null;
  sentCoupon: GiftCouponResponse | null = null;
  sendError = false;
  couponForm = this.createDefaultCouponForm();

  constructor(
    private customerRewardsService: CustomerRewardsService,
    private toastService: ToastService,
    public languageService: LanguageService,
  ) {}

  ngOnInit(): void {
    this.restorePageSizePreference();
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading = true;
    this.loadError = false;
    this.customerRewardsService.getTopCustomers(this.currentPage, this.pageSize).subscribe({
      next: (result) => {
        this.customers = result.content ?? [];
        this.currentPage = result.number ?? this.currentPage;
        this.totalPages = result.totalPages ?? 0;
        this.totalElements = result.totalElements ?? 0;
        this.loading = false;
      },
      error: () => {
        this.loadError = true;
        this.loading = false;
        this.toastService.add(this.languageService.t('dashboard.rewardsPage.loadFailed'), 'error');
      },
    });
  }

  changePage(page: number): void {
    if (page < 0 || page >= this.totalPages || this.loading) return;
    this.currentPage = page;
    this.loadCustomers();
  }

  setPageSize(pageSize: number): void {
    const size = Number(pageSize);
    if (!Number.isInteger(size) || size < 1 || size > 100 || this.loading) return;
    const shouldReload = size !== this.pageSize || this.currentPage !== 0;

    this.pageSize = size;
    this.customPageSize = size;
    this.savePageSizePreference(size);
    if (!shouldReload) return;

    this.currentPage = 0;
    this.loadCustomers();
  }

  applyCustomPageSize(): void {
    if (!this.isCustomPageSizeValid) return;
    this.setPageSize(this.customPageSize);
  }

  getRoleLabelKey(role: string | null | undefined): string {
    const normalizedRole = (role ?? '').toUpperCase();
    const supportedRoles = ['USER', 'SELLER', 'ADMIN', 'MANAGER', 'ADMINISTRATOR'];
    return `dashboard.rewardsPage.roles.${supportedRoles.includes(normalizedRole) ? normalizedRole : 'UNKNOWN'}`;
  }

  openGiftForm(customer: TopCustomer): void {
    this.selectedCustomer = customer;
    this.sentCoupon = null;
    this.sendError = false;
    this.couponForm = this.createDefaultCouponForm();
  }

  closeGiftForm(): void {
    if (this.sendingCoupon) return;
    this.selectedCustomer = null;
    this.sentCoupon = null;
    this.sendError = false;
  }

  sendGiftCoupon(): void {
    if (!this.selectedCustomer || this.sendingCoupon || !this.isCouponFormValid) return;
    const request: GiftCouponRequest = {
      discountType: this.couponForm.discountType,
      discountValue: this.couponForm.discountValue,
      minOrderAmount: this.couponForm.minOrderAmount,
      maxDiscountAmount: this.couponForm.maxDiscountAmount,
      endDate: `${this.couponForm.endDate}T23:59:59`,
    };

    this.sendingCoupon = true;
    this.sendError = false;
    this.customerRewardsService.sendGiftCoupon(this.selectedCustomer.userId, request).subscribe({
      next: (coupon) => {
        this.sentCoupon = coupon;
        this.sendingCoupon = false;
        this.toastService.add(this.languageService.t('dashboard.rewardsPage.giftSent'), 'success');
      },
      error: () => {
        this.sendError = true;
        this.sendingCoupon = false;
        this.toastService.add(this.languageService.t('dashboard.rewardsPage.giftFailed'), 'error');
      },
    });
  }

  get isCouponFormValid(): boolean {
    const discountValue = Number(this.couponForm.discountValue);
    const maxDiscount = this.couponForm.maxDiscountAmount;
    return Number.isFinite(discountValue)
      && discountValue > 0
      && (this.couponForm.discountType !== 'PERCENTAGE' || discountValue <= 100)
      && (!maxDiscount || maxDiscount > 0)
      && Boolean(this.couponForm.endDate)
      && new Date(`${this.couponForm.endDate}T23:59:59`).getTime() > Date.now();
  }

  get displayedFrom(): number {
    return this.totalElements === 0 ? 0 : this.currentPage * this.pageSize + 1;
  }

  get displayedTo(): number {
    return Math.min((this.currentPage + 1) * this.pageSize, this.totalElements);
  }

  get isCustomPageSizeValid(): boolean {
    const size = Number(this.customPageSize);
    return Number.isInteger(size) && size >= 1 && size <= 100;
  }

  private restorePageSizePreference(): void {
    try {
      const savedSize = localStorage.getItem(this.pageSizeStorageKey);
      if (savedSize === null) return;

      const size = Number(savedSize);
      if (!Number.isInteger(size) || size < 1 || size > 100) {
        localStorage.removeItem(this.pageSizeStorageKey);
        return;
      }

      this.pageSize = size;
      this.customPageSize = size;
    } catch {
      // Keep the default page size when browser storage is unavailable.
    }
  }

  private savePageSizePreference(size: number): void {
    try {
      localStorage.setItem(this.pageSizeStorageKey, String(size));
    } catch {
      // The selected page size still applies for the current visit.
    }
  }

  get maxDiscountValue(): number | null {
    return this.couponForm.discountType === 'PERCENTAGE' ? 100 : null;
  }

  private createDefaultCouponForm(): {
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    minOrderAmount: number | null;
    maxDiscountAmount: number | null;
    endDate: string;
  } {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 14);
    const localDate = new Date(expirationDate.getTime() - expirationDate.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 10);
    return {
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: null,
      maxDiscountAmount: null,
      endDate: localDate,
    };
  }
}