import { ProductsComponent } from './products.component';
import { of } from 'rxjs';

describe('ProductsComponent', () => {
  function createComponent(productsService: any = {}): ProductsComponent {
    return new ProductsComponent(
      { navigate: jasmine.createSpy('navigate') } as any,
      {} as any,
      productsService,
      {} as any,
      { add: jasmine.createSpy('add') } as any,
      { isLoggedIn: () => true } as any,
      {} as any,
      {} as any,
      { isRTL: false, t: (key: string) => key } as any,
    );
  }

  it('should create', () => {
    const component = createComponent();
    expect(component).toBeTruthy();
  });

  it('counts available and unavailable products on the current page', () => {
    const component = createComponent();
    component.products = [
      { productId: 1, allQuantity: 4 },
      { productId: 2, allQuantity: 0 },
      { productId: 3 },
    ];

    expect(component.inStockOnPage).toBe(1);
    expect(component.outOfStockOnPage).toBe(2);
  });

  it('filters all products or only products that are out of stock', () => {
    const component = createComponent();

    component.setStockFilter('outOfStock');

    expect(component.stockFilter).toBe('outOfStock');
    expect(component.filters.inStock).toBeFalse();
    expect(component.filters.notAvailable).toBeTrue();
    expect((component as any).router.navigate).toHaveBeenCalledWith(
      [],
      jasmine.objectContaining({
        queryParams: jasmine.objectContaining({ page: 1, inStock: false, notAvailable: true }),
        queryParamsHandling: 'merge',
      }),
    );

    component.setStockFilter('all');

    expect(component.stockFilter).toBe('all');
    expect(component.filters.notAvailable).toBeFalse();
  });

  it('saves a selected in-stock product for the homepage', () => {
    const productsService = {
      setFeaturedOnHome: jasmine.createSpy('setFeaturedOnHome').and.returnValue(of({ featuredOnHome: true })),
    };
    const component = createComponent(productsService);
    const product = {
      productId: 7,
      featuredOnHome: false,
      productVariations: [{ color: 'no_color', size: 'NO_SIZE', quantity: 3 }],
    } as any;

    component.toggleFeaturedOnHome(product);

    expect(productsService.setFeaturedOnHome).toHaveBeenCalledWith(7, true);
    expect(product.featuredOnHome).toBeTrue();
  });

  it('does not feature a product with no available variation stock', () => {
    const productsService = { setFeaturedOnHome: jasmine.createSpy('setFeaturedOnHome') };
    const component = createComponent(productsService);
    const product = {
      productId: 8,
      featuredOnHome: false,
      allQuantity: 0,
      productVariations: [{ color: 'no_color', size: 'NO_SIZE', quantity: 0 }],
    } as any;

    component.toggleFeaturedOnHome(product);

    expect(productsService.setFeaturedOnHome).not.toHaveBeenCalled();
    expect(product.featuredOnHome).toBeFalse();
  });

  it('selects and deselects only visible products while preserving other page selections', () => {
    const component = createComponent();
    component.products = [{ productId: 1 }, { productId: 2 }];
    component.selectedProductIds = [99];
    component.selectedProducts[99] = true;

    component.makeAllSelected({ target: { checked: true } } as any);
    expect(component.selectedProductIds).toEqual([99, 1, 2]);
    expect(component.areAllProductsSelected).toBeTrue();

    component.makeAllSelected({ target: { checked: false } } as any);
    expect(component.selectedProductIds).toEqual([99]);
    expect(component.areAllProductsSelected).toBeFalse();
  });
});
