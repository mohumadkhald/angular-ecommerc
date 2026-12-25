import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CouponService } from '../../service/coupon.service';
import { ToastService } from '../../service/toast.service';
import { Coupon, CouponRequest } from '../../interface/coupon';
import { AddCouponComponent } from '../add-coupon/add-coupon.component';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { FormsModule } from '@angular/forms';
import { LanguageService } from '../../service/language.service';
import { ThemeService } from '../../service/theme.service';

@Component({
  selector: 'app-coupons',
  standalone: true,
  imports: [CommonModule, MatProgressSpinner, FormsModule],
  templateUrl: './coupons.component.html',
  styleUrl: './coupons.component.css',
})
export class CouponsComponent implements OnInit {
  coupons: Coupon[] = [];
  loading = true;
  loadError = false;
  searchQuery = '';
  statusFilter: 'ALL' | 'ACTIVE' | 'INACTIVE' = 'ALL';

  constructor(
    private couponService: CouponService,
    private modalService: NgbModal,
    public toastService: ToastService,
    public languageService: LanguageService,
    public themeService: ThemeService
  ) {}

  ngOnInit(): void {
    this.loadCoupons();
  }

  loadCoupons(): void {
    this.loading = true;
    this.loadError = false;
    this.couponService.getAllCoupons().subscribe({
      next: (data) => {
        this.coupons = data ?? [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading coupons', err);
        this.loadError = true;
        this.loading = false;
        this.toastService.add(this.languageService.t('dashboard.couponPage.loadFailed'), 'error');
      },
    });
  }

  get activeCouponsCount(): number {
    return this.coupons.filter((coupon) => coupon.isActive && !this.isCouponExpired(coupon)).length;
  }

  get bannerCouponsCount(): number {
    return this.coupons.filter((coupon) => coupon.showOnBanner && coupon.isActive && !this.isCouponExpired(coupon)).length;
  }

  get expiredCouponsCount(): number {
    return this.coupons.filter((coupon) => this.isCouponExpired(coupon)).length;
  }

  get filteredCoupons(): Coupon[] {
    const query = this.searchQuery.trim().toLowerCase();
    return this.coupons.filter((coupon) => {
      const matchSearch =
        coupon.code.toLowerCase().includes(query) ||
        (coupon.description ?? '').toLowerCase().includes(query);
      const matchStatus =
        this.statusFilter === 'ALL' ||
        (this.statusFilter === 'ACTIVE' && coupon.isActive) ||
        (this.statusFilter === 'INACTIVE' && !coupon.isActive);
      return matchSearch && matchStatus;
    });
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.statusFilter = 'ALL';
  }

  usageProgress(coupon: Coupon): number {
    if (!coupon.usageLimit || coupon.usageLimit <= 0) return 0;
    return Math.min(100, (coupon.usedCount / coupon.usageLimit) * 100);
  }

  openAddCoupon(): void {
    const modalRef = this.modalService.open(AddCouponComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
    });

    modalRef.componentInstance.couponSaved.subscribe(() => {
      this.loadCoupons();
      this.toastService.add('Coupon added successfully', 'success');
    });
  }

  openEditCoupon(coupon: Coupon): void {
    const modalRef = this.modalService.open(AddCouponComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static',
    });

    modalRef.componentInstance.coupon = coupon;
    modalRef.componentInstance.couponSaved.subscribe(() => {
      this.loadCoupons();
      this.toastService.add('Coupon updated successfully', 'success');
    });
  }

  deleteCoupon(id: number): void {
    if (confirm(this.languageService.t('dashboard.couponPage.confirmDelete'))) {
      this.couponService.deleteCoupon(id).subscribe({
        next: () => {
          this.loadCoupons();
          this.toastService.add(this.languageService.t('dashboard.couponPage.deleteSuccess'), 'success');
        },
        error: (err) => {
          console.error('Error deleting coupon', err);
          this.toastService.add(this.languageService.t('dashboard.couponPage.deleteFailed'), 'error');
        },
      });
    }
  }

  toggleStatus(id: number): void {
    this.couponService.toggleCouponStatus(id).subscribe({
      next: () => {
        this.loadCoupons();
        this.toastService.add(this.languageService.t('dashboard.couponPage.statusUpdated'), 'success');
      },
      error: (err) => {
        console.error('Error toggling coupon status', err);
        this.toastService.add(this.languageService.t('dashboard.couponPage.statusUpdateFailed'), 'error');
      },
    });
  }

  toggleBannerVisibility(id: number): void {
    this.couponService.toggleCouponBanner(id).subscribe({
      next: () => {
        this.loadCoupons();
        this.toastService.add(this.languageService.t('dashboard.couponBannerUpdated'), 'success');
      },
      error: (err) => {
        console.error('Error toggling coupon banner visibility', err);
        this.toastService.add(this.languageService.t('dashboard.couponBannerUpdateFailed'), 'error');
      },
    });
  }

  isCouponExpired(coupon: Coupon): boolean {
    return new Date(coupon.endDate) < new Date();
  }
}
