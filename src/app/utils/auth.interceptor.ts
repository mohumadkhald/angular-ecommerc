// auth.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { UserService } from '../service/user.service';

// Flag to prevent multiple dialogs from showing at once
let errorDialogShown = false;

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const userService = inject(UserService);
  const router = inject(Router);
  const authToken = authService.getToken();
  const isLoginRequest = /\/auth\/login(?:[/?#]|$)/i.test(req.urlWithParams);

  // List of public URL patterns (static and dynamic)
  const publicUrlPatterns = [
    new RegExp('/api/home'),
    new RegExp('/api/sub-categories/find'),
    //  new RegExp('/api/sub-categories$'),
    new RegExp('/api/products/product-category/($|\\?)'),
    new RegExp('/api/products/\\d+/emails'), // Matches /api/products/{id}/emails
    new RegExp('/api/categories'),
    new RegExp('/api/products$'),
  ];

  // Check if the request URL matches any public pattern
  const isPublicUrl = publicUrlPatterns.some((pattern) =>
    pattern.test(req.url)
  );

  // Clone the request and add Authorization header only if it's not a public URL
  const clonedRequest =
    !isPublicUrl && authToken
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${authToken}`,
          },
        })
      : req;

  return next(clonedRequest).pipe(
    catchError((error) => {
      if ((error.status === 401 || error.status === 403) && !isLoginRequest) {
        // Only show expired session dialog if the user was actually logged in
        if (authToken) {
          authService.clearAuthState();
          userService.clear();
          router.navigate(['/auth/login'])
            .then(() => {
              setTimeout(() => {
                const dialogRef = authService.showExpiredSessionDialog(
                  'Your Session Expired'
                );

                // Wait until the dialog closes, then reload
                dialogRef.afterClosed().subscribe(() => {
                  window.location.reload();
                });
              }, 300); // let routing settle first
            });
        } else {
          // User was never logged in - show error dialog with the server message
          const errorMessage = error.error?.message || 'Please register to continue';
          if (!errorDialogShown) {
            errorDialogShown = true;
            setTimeout(() => {
              authService.showErrorDialog(errorMessage);
              // Reset flag after 3 seconds
              setTimeout(() => {
                errorDialogShown = false;
              }, 3000);
            }, 100);
          }
        }
      }
      return throwError(() => error);
    })
  );
};

