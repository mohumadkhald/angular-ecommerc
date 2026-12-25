import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { EMPTY } from 'rxjs';
import { PageDetailsComponent } from './page-details.component';
import { CartService } from '../../service/cart.service';
import { CartServerService } from '../../service/cart-server.service';
import { AuthService } from '../../service/auth.service';
import { ProductService } from '../../service/product.service';
import { ReviewService } from '../../service/review.service';
import { ToastService } from '../../service/toast.service';

describe('PageDetailsComponent', () => {
  let component: PageDetailsComponent;
  let fixture: ComponentFixture<PageDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageDetailsComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { params: EMPTY } },
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        { provide: NgbModal, useValue: { open: jasmine.createSpy('open') } },
        { provide: ProductService, useValue: {} },
        { provide: CartService, useValue: {} },
        { provide: CartServerService, useValue: {} },
        { provide: AuthService, useValue: { isLoggedIn: () => false } },
        { provide: ReviewService, useValue: {} },
        { provide: ToastService, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PageDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('allows adding a product with stock but no variation list', () => {
    component.productItem = { allQuantity: 4 };
    component.quantity = 2;

    expect(component.validateQuantity()).toBeTrue();
    expect(component.maxQuantity).toBe(4);
  });

  it('renders product stock without changing a checked binding', () => {
    component.productItem = {
      productTitle: 'Example product',
      imageUrls: [],
      productVariations: [],
      allQuantity: 4,
      inStock: true,
      price: 10,
      discountPercent: 0,
    };
    component.loading = false;

    expect(() => fixture.detectChanges()).not.toThrow();
  });
});
