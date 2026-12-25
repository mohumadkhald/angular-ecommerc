import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../service/auth.service';
import { CartService } from '../../service/cart.service';
import { LanguageService } from '../../service/language.service';
import { NotificationService } from '../../service/notification.service';
import { OAuth2Service } from '../../service/oauth2.service';
import { ToastService } from '../../service/toast.service';
import { UserService } from '../../service/user.service';
import { AuthComponent } from './auth.component';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;
  let languageServiceMock: { isRTL: boolean; t: (key: string) => string };

  beforeEach(async () => {
    languageServiceMock = { isRTL: false, t: (key: string) => key };

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of({ get: (name: string) => name === 'state' ? 'register' : null }),
            queryParams: of({}),
            snapshot: { queryParams: {}, queryParamMap: { get: () => null } },
          },
        },
        {
          provide: Router,
          useValue: {
            navigateByUrl: jasmine.createSpy('navigateByUrl'),
            navigate: jasmine.createSpy('navigate'),
          },
        },
        { provide: AuthService, useValue: { isLoggedIn: () => false } },
        { provide: OAuth2Service, useValue: {} },
        { provide: CartService, useValue: {} },
        { provide: ToastService, useValue: {} },
        { provide: NotificationService, useValue: {} },
        { provide: UserService, useValue: {} },
        { provide: LanguageService, useValue: languageServiceMock },
      ],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the registration form when opened on the register route', () => {
    const container = fixture.nativeElement.querySelector('.container');

    expect(container.classList).toContain('right-panel-active');
    expect(fixture.nativeElement.textContent).toContain('auth.signUpLink');
  });

  it('sets the auth layout direction from the selected language', () => {
    const container = fixture.nativeElement.querySelector('.container');

    expect(container.getAttribute('dir')).toBe('ltr');

    languageServiceMock.isRTL = true;
    fixture.detectChanges();

    expect(container.getAttribute('dir')).toBe('rtl');
  });

  it('updates the route when switching between login and registration', () => {
    const router = TestBed.inject(Router);

    component.showSignIn();
    expect(router.navigate).toHaveBeenCalledWith(['/auth', 'login'], { queryParamsHandling: 'preserve' });

    component.showSignUp();
    expect(router.navigate).toHaveBeenCalledWith(['/auth', 'register'], { queryParamsHandling: 'preserve' });
  });

  it('shows invalid credentials when the login error has no errors object', () => {
    const dialog = TestBed.inject(MatDialog);
    spyOn(dialog, 'open');

    expect(() => component.handleError({ status: 401, error: { message: 'Invalid Credentials' } })).not.toThrow();
    expect(dialog.open).toHaveBeenCalledWith(jasmine.any(Function), jasmine.objectContaining({
      data: { message: 'auth.invalidCredentials' },
    }));
  });
});
