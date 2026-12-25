import { getPostLoginRoute } from './auth-navigation';

describe('getPostLoginRoute', () => {
  it('sends an administrator to the dashboard by default', () => {
    expect(getPostLoginRoute('ADMIN', null)).toBe('/dashboard');
  });

  it('sends a customer to the storefront by default', () => {
    expect(getPostLoginRoute('USER', null)).toBe('/');
  });

  it('returns an authenticated customer to the requested internal page', () => {
    expect(getPostLoginRoute('USER', '/wishlist')).toBe('/wishlist');
  });

  it('does not redirect a non-administrator to the admin dashboard', () => {
    expect(getPostLoginRoute('USER', '/dashboard/orders')).toBe('/');
  });

  it('rejects external and authentication routes as return destinations', () => {
    expect(getPostLoginRoute('ADMIN', '//example.com')).toBe('/dashboard');
    expect(getPostLoginRoute('USER', '/auth/login')).toBe('/');
  });
});