import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { UserService } from '../service/user.service';
import { AuthInterceptor } from './auth.interceptor';

describe('AuthInterceptor', () => {
  it('lets login errors reach the auth form without opening a second dialog', async () => {
    const showErrorDialog = jasmine.createSpy('showErrorDialog');
    const authService = {
      getToken: () => null,
      showErrorDialog,
    };
    const injector = Injector.create({
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: UserService, useValue: {} },
        { provide: Router, useValue: {} },
      ],
    });
    const request = new HttpRequest('POST', '/api/auth/login', {
      email: 'customer@example.com',
      password: 'wrong-password',
    });
    const loginError = new HttpErrorResponse({
      status: 401,
      error: { message: 'Bad Credentials' },
    });
    let receivedError: unknown;

    await new Promise<void>((resolve) => {
      runInInjectionContext(injector, () =>
        AuthInterceptor(request, () => throwError(() => loginError)).subscribe({
          error: (error) => {
            receivedError = error;
            resolve();
          },
        }),
      );
    });

    expect(receivedError).toBe(loginError);
    expect(showErrorDialog).not.toHaveBeenCalled();
  });
});