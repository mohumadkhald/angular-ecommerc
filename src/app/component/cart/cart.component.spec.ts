import { FormBuilder } from '@angular/forms';
import { of } from 'rxjs';
import { CartComponent } from './cart.component';

describe('CartComponent', () => {
  it('loads and selects a saved address for checkout', () => {
    const savedAddress = {
      addressId: 12,
      fullAddress: '123 Main Street',
      postalCode: '12345',
      city: 'Springfield',
      userId: 8,
    };
    const addressService = {
      getMyAddresses: jasmine.createSpy().and.returnValue(of([savedAddress])),
      getSelectedAddress: jasmine.createSpy().and.returnValue(null),
      saveSelectedAddress: jasmine.createSpy(),
    };
    const cartService = {
      count$: of(0),
      getCart: () => [],
      getTotalPrice: () => 0,
      getTotalDiscountedPrice: () => 0,
    };
    const cartServerService = {
      count$: of(0),
      getCart: () => of([]),
      getTotalPrice: () => 0,
      getTotalDiscountedPrice: () => 0,
    };
    const component = new CartComponent(
      cartService as any,
      { isLoggedIn: () => true } as any,
      cartServerService as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      new FormBuilder(),
      {} as any,
      { getApiUri: () => '/api' } as any,
      {} as any,
      {} as any,
      addressService as any,
    );

    component.ngOnInit();

    expect(component.savedAddresses).toEqual([savedAddress]);
    expect(component.selectedSavedAddress).toEqual(savedAddress);
    expect(component.addressForm.value).toEqual({
      street: '123 Main Street',
      city: 'Springfield',
      state: '',
      postalCode: '12345',
      country: '',
    });
    expect(component.addressForm.valid).toBeTrue();
    expect(addressService.saveSelectedAddress).toHaveBeenCalledWith(8, savedAddress);
  });
});
