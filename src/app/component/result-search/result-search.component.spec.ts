import { ResultSearchComponent } from './result-search.component';
import { BehaviorSubject, of } from 'rxjs';

describe('ResultSearchComponent', () => {
  it('searches all categories and restores stock state from search results', () => {
    const serverProduct = {
      productId: 7,
      productTitle: 'Desk lamp',
      imageUrls: [],
      price: 25,
      discountPercent: 0,
      allQuantity: 4,
      productVariation: [{ color: 'no_color', size: 'NO_SIZE', quantity: 4 }],
      subCategory: { id: 2, name: 'Lighting', img: null, categoryId: 1 },
    };
    const productService = {
      searchProducts: jasmine.createSpy().and.returnValue(of({
        results: [serverProduct],
        totalResults: 1,
        totalPages: 1,
        currentPage: 0,
        pageSize: 20,
        query: 'desk lamp',
      })),
    };
    const route = {
      queryParams: of({ category: 'all', search: '  desk lamp  ', page: '1' }),
      snapshot: { queryParams: {} },
    };
    const component = new ResultSearchComponent(
      productService as any,
      route as any,
      { navigate: jasmine.createSpy() } as any,
      {} as any,
      {} as any
    );

    component.ngOnInit();

    expect(productService.searchProducts).toHaveBeenCalledWith(
      'desk lamp', undefined, 'createdAt', 'desc', 0, 25000, 0, 20, [], [], null
    );
    expect(component.products[0].inStock).toBeTrue();
    expect(component.products[0].productVariations).toEqual(serverProduct.productVariation);
    expect(component.totalPages).toEqual([1]);
  });

  it('loads the selected page from the search route', () => {
    const queryParams = new BehaviorSubject({ category: 'all', search: 'desk lamp', page: '1' });
    const route = {
      queryParams,
      snapshot: { queryParams: queryParams.value },
    };
    const productService = {
      searchProducts: jasmine.createSpy().and.callFake((
        _query: string,
        _category: string | undefined,
        _sortBy: string,
        _sortDirection: string,
        _minPrice: number,
        _maxPrice: number,
        page: number,
      ) => of({
        results: [],
        totalResults: 60,
        totalPages: 3,
        currentPage: page,
        pageSize: 20,
        query: 'desk lamp',
      })),
    };
    const router = {
      navigate: jasmine.createSpy().and.callFake((_commands: unknown[], extras: any) => {
        route.snapshot.queryParams = extras.queryParams;
        queryParams.next(extras.queryParams);
        return Promise.resolve(true);
      }),
    };
    const component = new ResultSearchComponent(
      productService as any,
      route as any,
      router as any,
      {} as any,
      {} as any
    );

    component.ngOnInit();
    component.onPageChange(2);

    expect(router.navigate).toHaveBeenCalled();
    expect(productService.searchProducts.calls.mostRecent().args[6]).toBe(1);
    expect(component.currentPage).toBe(2);
  });
});
