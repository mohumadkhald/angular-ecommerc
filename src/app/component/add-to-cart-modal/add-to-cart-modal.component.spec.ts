import { of } from 'rxjs';
import { AddToCartModalComponent } from './add-to-cart-modal.component';

describe('AddToCartModalComponent', () => {
  let component: AddToCartModalComponent;
  let dialogRef: jasmine.SpyObj<any>;
  let cartService: jasmine.SpyObj<any>;
  let cartServerService: jasmine.SpyObj<any>;
  let loggedIn: boolean;

  beforeEach(() => {
    dialogRef = jasmine.createSpyObj('MatDialogRef', ['close']);
    cartService = jasmine.createSpyObj('CartService', ['addToCart']);
    cartServerService = jasmine.createSpyObj('CartServerService', ['addToCart']);
    cartServerService.addToCart.and.returnValue(of(1));
    loggedIn = false;

    component = new AddToCartModalComponent(
      dialogRef,
      cartService,
      { isLoggedIn: () => loggedIn } as any,
      cartServerService,
      {
        isRTL: false,
        t: (key: string) => key,
      } as any,
    );
    component.product = {
      productId: 42,
      productTitle: 'Search product',
      imageUrls: ['/product.jpg'],
      price: 20,
      discountPercent: 10,
      discountPrice: 18,
      productVariation: [
        { color: 'red', size: 'SMALL', quantity: 3 },
        { color: 'blue', size: 'MEDIUM', quantity: 0 },
      ],
    };
    component.ngOnInit();
  });

  it('uses the search API variation key and adds the selected item as a guest', () => {
    spyOn(component, 'close');

    expect(component.availableSizes).toEqual(['SMALL']);
    component.onSizeChange('SMALL');
    expect(component.availableColors).toEqual(['red']);
    component.selectedColor = 'red';
    component.onColorChange();
    component.quantity = 2;
    component.addToCart();

    expect(cartService.addToCart).toHaveBeenCalledWith(jasmine.objectContaining({
      productId: 42,
      size: 'SMALL',
      color: 'red',
      quantity: 2,
    }));
    expect(component.close).toHaveBeenCalledWith('added');
  });

  it('adds the selected search result to the server cart for a signed-in user', () => {
    loggedIn = true;
    spyOn(component, 'close');
    component.onSizeChange('SMALL');
    component.selectedColor = 'red';
    component.onColorChange();

    component.addToCart();

    expect(cartServerService.addToCart).toHaveBeenCalledWith(jasmine.objectContaining({
      productId: 42,
      size: 'SMALL',
      color: 'red',
      quantity: 1,
    }));
    expect(component.close).toHaveBeenCalledWith('added');
  });

  it('validates a manually entered quantity against selected variation stock', () => {
    component.onSizeChange('SMALL');
    component.selectedColor = 'red';
    component.onColorChange();
    component.quantity = 3;
    expect(component.validateQuantity()).toBeTrue();

    component.quantity = 4;
    expect(component.validateQuantity()).toBeFalse();

    component.quantity = 1.5;
    expect(component.validateQuantity()).toBeFalse();
  });

  it('waits for the exit animation before closing the dialog', () => {
    jasmine.clock().install();
    try {
      component.close('added');

      expect(component.isClosing).toBeTrue();
      expect(dialogRef.close).not.toHaveBeenCalled();

      jasmine.clock().tick(280);
      expect(dialogRef.close).toHaveBeenCalledWith('added');

      component.close('again');
      jasmine.clock().tick(280);
      expect(dialogRef.close).toHaveBeenCalledTimes(1);
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('uses the same modal to add simple products with the available stock limit', () => {
    spyOn(component, 'close');
    component.product = {
      productId: 43,
      productTitle: 'Simple product',
      imageUrls: ['/simple-product.jpg'],
      price: 12,
      productVariations: [{ color: 'no_color', size: 'NO_SIZE', quantity: 4 }],
    };

    component.ngOnInit();

    expect(component.isSimpleProduct).toBeTrue();
    expect(component.maxQuantity).toBe(4);
    component.quantity = 3;
    component.addToCart();

    expect(cartService.addToCart).toHaveBeenCalledWith(jasmine.objectContaining({
      productId: 43,
      size: 'NO_SIZE',
      color: 'no_color',
      quantity: 3,
    }));
    expect(component.close).toHaveBeenCalledWith('added');

    component.quantity = 5;
    component.addToCart();
    expect(cartService.addToCart).toHaveBeenCalledTimes(1);
  });

  it('shows translated option names when Arabic is active', () => {
    (component.languageService as any).isRTL = true;
    spyOn(component.languageService, 't').and.callFake((key: string) => {
      const translations: Record<string, string> = {
        'addToCartModal.sizeOptions.small': 'صغير',
        'addToCartModal.colorOptions.red': 'أحمر',
      };
      return translations[key] ?? key;
    });

    expect(component.optionLabel('SMALL', 'size')).toBe('صغير');
    expect(component.optionLabel('red', 'color')).toBe('أحمر');
  });
});