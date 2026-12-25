import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';
import { AddressService } from './address.service';

describe('AddressService', () => {
  let service: AddressService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AddressService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => 'test-token' } },
        { provide: ConfigService, useValue: { getApiUri: () => '/api' } },
      ],
    });

    service = TestBed.inject(AddressService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTestingController.verify());

  it('requests reverse-geocoded address fields with the authenticated user token', () => {
    const result = {
      fullAddress: '10 Main Street',
      city: 'Springfield',
      postalCode: '12345',
    };

    service.reverseGeocode(39.7817, -89.6501, 'ar').subscribe((address) => {
      expect(address).toEqual(result);
    });

    const request = httpTestingController.expectOne((req) =>
      req.url === '/api/address/reverse-geocode'
      && req.params.get('lat') === '39.7817'
      && req.params.get('lon') === '-89.6501'
      && req.params.get('language') === 'ar',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush(result);
  });

  it('deletes a saved address with the authenticated user token', () => {
    service.deleteAddress(12).subscribe();

    const request = httpTestingController.expectOne('/api/address/12');
    expect(request.request.method).toBe('DELETE');
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush(true);
  });

  it('clears the locally selected address for a user', () => {
    const address = {
      addressId: 12,
      fullAddress: '10 Main Street',
      city: 'Springfield',
      userId: 9,
    };
    service.saveSelectedAddress(9, address);

    service.clearSelectedAddress(9);

    expect(service.getSelectedAddress(9)).toBeNull();
  });
});