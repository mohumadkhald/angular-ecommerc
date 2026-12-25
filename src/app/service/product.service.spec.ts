import { HttpParams } from '@angular/common/http';
import { of } from 'rxjs';
import { ProductService } from './product.service';

describe('ProductService', () => {
  it('requests discounted products from the filtered products endpoint', () => {
    const http = jasmine.createSpyObj('HttpClient', ['get']);
    http.get.and.returnValue(of({ content: [] }));
    const service = new ProductService(http, { getApiUri: () => '/api' } as any);

    service.getProducts('Shoes', '', 'price', 'asc', 0, 250000, 0, 20, [], [], null, true).subscribe();

    const [url, options] = http.get.calls.mostRecent().args;
    const params = options.params as HttpParams;
    expect(url).toBe('/api/products');
    expect(params.get('subCategory')).toBe('Shoes');
    expect(params.get('discountedOnly')).toBe('true');
  });
});
