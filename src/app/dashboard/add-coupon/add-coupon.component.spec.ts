import { TestBed } from '@angular/core/testing';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { of } from 'rxjs';
import { Coupon } from '../../interface/coupon';
import { CouponService } from '../../service/coupon.service';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';
import { AddCouponComponent } from './add-coupon.component';

describe('AddCouponComponent', () => {
  let component: AddCouponComponent;
  let couponService: jasmine.SpyObj<CouponService>;

  beforeEach(async () => {
    couponService = jasmine.createSpyObj<CouponService>('CouponService', [
      'createCoupon',
      'updateCoupon',
    ]);

    await TestBed.configureTestingModule({
      imports: [AddCouponComponent],
      providers: [
        { provide: CouponService, useValue: couponService },
        { provide: NgbActiveModal, useValue: jasmine.createSpyObj('NgbActiveModal', ['close', 'dismiss']) },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['add']) },
        { provide: LanguageService, useValue: { t: (key: string) => key } },
      ],
    }).compileComponents();

    component = TestBed.createComponent(AddCouponComponent).componentInstance;
  });

  it('sends date-only edit values as LocalDateTime values', () => {
    couponService.updateCoupon.and.returnValue(of({} as Coupon));
    component.coupon = { id: 8 } as Coupon;
    component.form = {
      code: 'SAVE10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      startDate: '2026-03-20',
      endDate: '2026-03-31',
    };

    component.save();

    expect(couponService.updateCoupon).toHaveBeenCalledWith(
      8,
      jasmine.objectContaining({
        startDate: '2026-03-20T00:00:00',
        endDate: '2026-03-31T23:59:59',
      })
    );
  });
});