import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { AuthService } from '../../service/auth.service';
import { CartService } from '../../service/cart.service';
import { ToastService } from '../../service/toast.service';
import { WishlistService } from '../../service/wishlist.service';
import { LanguageService } from '../../service/language.service';
import { AddToCartModalComponent } from '../add-to-cart-modal/add-to-cart-modal.component';
import { ProductCardComponent } from './product-card.component';

describe('ProductCardComponent', () => {
  let component: ProductCardComponent;
  let fixture: ComponentFixture<ProductCardComponent>;
  let dialog: jasmine.SpyObj<MatDialog>;
  let modalRef: { componentInstance: { product?: any }; afterClosed: () => any };

  beforeEach(async () => {
    dialog = jasmine.createSpyObj('MatDialog', ['open']);
    modalRef = { componentInstance: {}, afterClosed: () => of(null) };
    dialog.open.and.returnValue(modalRef as any);

    await TestBed.configureTestingModule({
      imports: [ProductCardComponent],
      providers: [
        { provide: Router, useValue: { navigate: jasmine.createSpy('navigate') } },
        { provide: CartService, useValue: { getCart: () => [] } },
        { provide: MatDialog, useValue: dialog },
        { provide: ToastService, useValue: { add: jasmine.createSpy('add') } },
        { provide: AuthService, useValue: { isLoggedIn: () => false } },
        { provide: WishlistService, useValue: {} },
        { provide: LanguageService, useValue: { t: (key: string) => key } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductCardComponent);
    component = fixture.componentInstance;
    component.product = {
      productId: 1,
      productTitle: 'Sample product',
      price: 10,
      discountPercent: 0,
      inStock: true,
      imageUrls: [],
      productVariations: [],
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders products without images or variations', () => {
    component.product = {
      productId: 1,
      productTitle: 'Product without optional lists',
      price: 10,
      discountPercent: 0,
      inStock: true,
    };

    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('uses the available quantity when the API does not include inStock', () => {
    component.product = {
      productId: 2,
      productTitle: 'In-stock product',
      price: 10,
      discountPercent: 0,
      allQuantity: 5,
      productVariations: [{ color: 'no_color', size: 'no_size', quantity: 5 }],
    };

    fixture.detectChanges();

    const stockStatus = fixture.nativeElement.querySelector('.stock-status') as HTMLElement;
    expect(stockStatus.classList).toContain('in-stock');
    expect(stockStatus.classList).not.toContain('out-of-stock');
    expect(stockStatus.textContent).toContain('productManagement.inStock');
  });

  it('opens the wishlist add-to-cart modal for simple products from the product list', () => {
    component.product = {
      productId: 3,
      productTitle: 'Simple product',
      imageUrls: ['/simple-product.jpg'],
      price: 12,
      productVariations: [{ color: 'no_color', size: 'NO_SIZE', quantity: 4 }],
    };
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.btn-cart-icon') as HTMLButtonElement).click();

    expect(dialog.open).toHaveBeenCalledWith(
      AddToCartModalComponent,
      jasmine.objectContaining({ disableClose: true })
    );
    expect(modalRef.componentInstance.product).toBe(component.product);
  });
});