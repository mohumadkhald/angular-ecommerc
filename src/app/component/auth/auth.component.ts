import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { CartService } from '../../service/cart.service';
import { OAuth2Service } from '../../service/oauth2.service';
import { ErrorDialogComponent } from '../error-dialog/error-dialog.component';
import { ModalSendResetPasswordComponent } from '../modal-send-reset-password/modal-send-reset-password.component';
import { ToastService } from '../../service/toast.service';
import { NotificationService } from '../../service/notification.service';
import { UserService } from '../../service/user.service';
import { LanguageService } from '../../service/language.service';
import { take } from 'rxjs';
import { getPostLoginRoute } from '../../utils/auth-navigation';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatProgressSpinner,
  ],
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.css'],
})
export class AuthComponent implements OnInit {
  registerForm: FormGroup;
  loginForm: FormGroup;
  loading: boolean = true; // Spinner visibility
  isRegisterView = false;
  isLogin!: boolean; // Check if the user is logged in
  formErrors: any = {}; // Store form errors
  isDialogOpen: boolean = false; // Track if the modal is open

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private dialog: MatDialog,
    private router: Router,
    private route: ActivatedRoute,
    private oauth2Service: OAuth2Service,
    private cartService: CartService,
    private toast: ToastService,
    private notificationService: NotificationService,
    private userService: UserService,
    public languageService: LanguageService,
  ) {
    // Initialize forms with validation rules
    this.registerForm = this.fb.group({
      firstName: [
        '',
        [
          Validators.required,
          Validators.pattern('^[^0-9]{3,}$'),
          this.noLeadingTrailingSpaces,
        ],
      ],
      lastName: [
        '',
        [
          Validators.required,
          Validators.pattern('^[^0-9]{3,}$'),
          this.noLeadingTrailingSpaces,
        ],
      ],
      email: ['', [Validators.required, Validators.email]],
      password: [
        '',
        [
          Validators.required,
          Validators.pattern('^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z]).{8,}$'),
        ],
      ],
      gender: ['', Validators.required],
      role: ['', Validators.required],
    });

    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
      remember: [],
    });
  }

  ngOnInit(): void {
    this.isLogin = this.authService.isLoggedIn();

    // ✅ 1. Redirect immediately if already logged in
    if (this.isLogin) {
      this.router.navigateByUrl(
        getPostLoginRoute(
          this.authService.getRole(),
          this.route.snapshot.queryParamMap.get('returnUrl'),
        ),
      );
      return;
    }

    // ✅ 2. Show form based on path param (/auth/login or /auth/register)
    // Default to 'register' if no state param (e.g., navigating to /auth)
    this.route.paramMap.subscribe((params) => {
      const state = params.get('state') || 'register';
      this.isRegisterView = state === 'register';
    });

    // ✅ 3. Read query params instantly (for token or errors)
    const params = this.route.snapshot.queryParams;
    const token = params['token'];
    const role = params['role'];
    const newUser = params['newUser'];

    // ✅ 4. Handle Google/OAuth2 callback token
    if (token) {
      this.authService.saveToken(token);
      if (role) this.authService.saveRole(role);

      if (newUser === 'true') {
        localStorage.setItem('firstPwdSet', 'true');
      }

      this.cartService.syncCartFromLocalStorage();
      this.router.navigateByUrl(
        getPostLoginRoute(
          this.authService.getRole(),
          this.route.snapshot.queryParamMap.get('returnUrl'),
        ),
      );
      return;
    }

    // ✅ 5. Handle errors dynamically
    this.route.queryParams.subscribe((qp) => {
      const state = qp['state'] || 'login'; // default to login if missing
      const decoded = decodeURIComponent(window.location.href);
      const match = decoded.match(/error=([^&]+)/);

      if (match) {
        const message = decodeURIComponent(match[1]);
        this.showErrorDialog(message);

        // ✅ Clean URL & fix state (show correct form after alert)
        this.router.navigate(['/auth', state], { replaceUrl: true });

        // ✅ Also update the visible form instantly
        this.isRegisterView = state === 'register';
      }
    });

    // ✅ 6. End loading spinner quickly
    this.loading = false;
  }

  // Form validation helper
  noLeadingTrailingSpaces(control: any) {
    const value = control.value || '';
    return value.trim() !== value ? { trimmed: true } : null;
  }

  // Toggle to show Sign In form

  showSignIn() {
    this.isRegisterView = false;
    this.router.navigate(['/auth', 'login'], { queryParamsHandling: 'preserve' });
  }

  showSignUp() {
    this.isRegisterView = true;
    this.router.navigate(['/auth', 'register'], { queryParamsHandling: 'preserve' });
  }

  // Login method
  login() {
    if (this.loginForm.valid) {
      const { email, password, remember } = this.loginForm.value;

      this.authService.login(email.trim(), password.trim(), remember).subscribe(
        (response) => {
          this.cartService.syncCartFromLocalStorage();
          this.authService.saveToken(response.token);
          // ✅ Trigger notification FIRST
          // this.notify();

          // then navigate
          this.router.navigateByUrl(
            getPostLoginRoute(
              this.authService.getRole(),
              this.route.snapshot.queryParamMap.get('returnUrl'),
            ),
          );

          this.toast.add('Your Login Success Have a Nice Time', 'success');
        },
        (error) => this.handleError(error),
      );
    }
  }

  // Register method
  register() {
    if (this.registerForm.valid) {
      const { firstName, lastName, email, password, gender, role } =
        this.registerForm.value;
      this.authService
        .register(
          firstName.trim(),
          lastName.trim(),
          email.trim(),
          password.trim(),
          gender,
          role,
        )
        .subscribe(
          (response) => {
            this.authService.saveToken(response.token);
            this.router.navigateByUrl(
              getPostLoginRoute(
                this.authService.getRole(),
                this.route.snapshot.queryParamMap.get('returnUrl'),
              ),
            );
            this.cartService.syncCartFromLocalStorage();
            this.cartService.clearCart();
            this.toast.add(
              'You Are Register Welcome To Commerce WebSite',
              'success',
            );
          },
          (error) => this.handleError(error),
        );
    }
  }

  handleError(error: any) {
    const response = error?.error;
    if (error?.status === 400 && Array.isArray(response?.violations)) {
      this.displayServerErrors(response.violations);
      return;
    }

    const errors = response?.errors;
    const validationMessage = errors && typeof errors === 'object'
      ? Object.values(errors)
        .map((value) => Array.isArray(value) ? value.join(', ') : value)
        .filter((value) => typeof value === 'string')
        .join(', ')
      : '';
    const serverMessage = typeof response?.message === 'string' ? response.message : '';
    const isInvalidCredentials = /^(invalid credentials|bad credentials)$/i.test(serverMessage.trim());
    const message = isInvalidCredentials
      ? this.languageService.t('auth.invalidCredentials')
      : validationMessage || serverMessage || this.languageService.t('auth.requestFailed');

    this.showErrorDialog(message);
  }

  displayServerErrors(violations: any) {
    this.formErrors = {};
    violations.forEach((violation: any) => {
      this.formErrors[violation.fieldName] = violation.message;
    });
  }

  showErrorDialog(message: string): void {
    this.dialog.open(ErrorDialogComponent, {
      width: '350px',
      height: '200px',
      data: { message },
    });
  }

  openDialog(): void {
    if (this.isDialogOpen) return; // Exit if dialog is already open

    this.isDialogOpen = true;
    const dialogRef = this.dialog.open(ModalSendResetPasswordComponent, {
      width: '480px',
      maxWidth: 'calc(100vw - 24px)',
      data: { name: 'Send Reset Password' },
      panelClass: 'password-dialog-panel',
    });

    dialogRef.afterClosed().subscribe(() => {
      this.isDialogOpen = false;
    });
  }

  initiateGoogleLogin() {
    this.oauth2Service.initiateGoogleLogin();
  }

  initiateFaceLogin() {
    this.oauth2Service.initiateFaceLogin();
  }

  // Navigation functions
  navigateToSignIn() {
    this.showSignIn();
  }

  navigateToSignUp() {
    this.showSignUp();
  }

  notify() {
    this.userService.username$.pipe(take(1)).subscribe((username) => {
      this.notificationService.showNotification(
        `Hello ${username} 👋`,
        'This is your first desktop notification!',
      );
      console.log('Notification sent');
    });
  }
}
