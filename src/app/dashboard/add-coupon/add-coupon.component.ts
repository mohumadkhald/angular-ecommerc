import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { CouponService } from '../../service/coupon.service';
import { ToastService } from '../../service/toast.service';
import { Coupon, CouponRequest } from '../../interface/coupon';
import { LanguageService } from '../../service/language.service';
import { ThemeService } from '../../service/theme.service';

@Component({
  selector: 'app-add-coupon',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-coupon.component.html',
  styleUrl: './add-coupon.component.css',
})
export class AddCouponComponent {
  @Output() couponSaved = new EventEmitter<void>();

  coupon: Coupon | null = null;
  form: CouponRequest = {
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: 0,
    minOrderAmount: null,
    maxDiscountAmount: null,
    usageLimit: null,
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    showOnBanner: false,
  };
  submitting = false;

  constructor(
    public modal: NgbActiveModal,
    private couponService: CouponService,
    private toastService: ToastService,
    public languageService: LanguageService,
    public themeService: ThemeService
  ) {}

  ngOnInit(): void {
    if (this.coupon) {
      this.form = {
        code: this.coupon.code,
        description: this.coupon.description,
        discountType: this.coupon.discountType,
        discountValue: this.coupon.discountValue,
        minOrderAmount: this.coupon.minOrderAmount,
        maxDiscountAmount: this.coupon.maxDiscountAmount,
        usageLimit: this.coupon.usageLimit,
        startDate: this.coupon.startDate.split('T')[0],
        endDate: this.coupon.endDate.split('T')[0],
        showOnBanner: this.coupon.showOnBanner ?? false,
      };
    }
  }

  save(): void {
    if (!this.form.code || !this.form.endDate) {
      this.toastService.add('Please fill in all required fields', 'error');
      return;
    }

    this.submitting = true;
    const request: CouponRequest = {
      ...this.form,
      startDate: `${this.form.startDate}T00:00:00`,
      endDate: `${this.form.endDate}T23:59:59`,
    };

    if (this.coupon) {
      this.couponService.updateCoupon(this.coupon.id, request).subscribe({
        next: () => {
          this.submitting = false;
          this.couponSaved.emit();
          this.modal.close('updated');
        },
        error: (err) => {
          this.submitting = false;
          this.toastService.add('Failed to update coupon', 'error');
        },
      });
    } else {
      this.couponService.createCoupon(request).subscribe({
        next: () => {
          this.submitting = false;
          this.couponSaved.emit();
          this.modal.close('added');
        },
        error: (err) => {
          this.submitting = false;
          this.toastService.add('Failed to create coupon', 'error');
        },
      });
    }
  }
}
