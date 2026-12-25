export function getPostLoginRoute(role: string, returnUrl: string | null): string {
  const isInternalRoute =
    typeof returnUrl === 'string' &&
    returnUrl.startsWith('/') &&
    !returnUrl.startsWith('//') &&
    !returnUrl.startsWith('/auth') &&
    returnUrl !== '/logout';
  const isAdmin = role.toUpperCase() === 'ADMIN';

  if (isInternalRoute && (isAdmin || !returnUrl.startsWith('/dashboard'))) {
    return returnUrl;
  }

  return isAdmin ? '/dashboard' : '/';
}