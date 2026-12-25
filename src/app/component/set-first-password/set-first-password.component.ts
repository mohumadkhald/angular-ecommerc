import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, Inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { ToastService } from '../../service/toast.service';
import { ConfigService } from '../../service/config.service';
import { LanguageService } from '../../service/language.service';
import { AuthService } from '../../service/auth.service';

@Component({
  selector: 'app-set-first-password',
  standalone: true,
  imports: [
    MatDialogModule,
    CommonModule,
    ReactiveFormsModule,
  ],
  templateUrl: './set-first-password.component.html',
  styleUrl: './set-first-password.component.css',
})
export class SetFirstPasswordComponent {
  setPwdForm: FormGroup;
  responseMessage: string = '';
  confirmPasswordBlurred: boolean = false;
  baseUrl: string;
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<SetFirstPasswordComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private fb: FormBuilder,
    private http: HttpClient,
    public toastService: ToastService,
    private configService: ConfigService,
    private authService: AuthService,
    public languageService: LanguageService,
  ) {
    this.baseUrl = configService.getApiUri();
    this.dialogRef.disableClose = true;
    this.setPwdForm = this.fb.group(
      {
        email: [{ value: data.email, disabled: true }],
        password: [
          '',
          [
            Validators.required,
            Validators.pattern('^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z]).{8,}$'),
          ],
        ],
        confirmPassword: ['', Validators.required],
      },
      { validator: this.passwordMatchValidator }
    );
  }

  passwordMatchValidator: ValidatorFn = (
    group: AbstractControl
  ): { [key: string]: any } | null => {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password && confirmPassword && password === confirmPassword
      ? null
      : { mismatch: true };
  };

  onOkClick(): void {
    if (this.saving) {
      return;
    }

    if (this.setPwdForm.valid) {
      const formValue = this.setPwdForm.getRawValue();
      const url = `${this.baseUrl}/auth/setFirstPwd`;
      const body = {
        password: formValue.password,
      };

      // token value
      const token = this.authService.getToken();
      if (!token) {
        this.responseMessage = this.languageService.t('passwordModal.updateFailed');
        return;
      }
      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

      this.saving = true;
      this.responseMessage = '';
      this.http.patch(url, body, { headers }).subscribe({
        next: (response: any) => {
          this.saving = false;
          localStorage.setItem('newUser', 'false');
          this.toastService.add(response?.message || this.languageService.t('passwordModal.updated'), 'success');
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.saving = false;
          if (error.error?.errors) {
            this.responseMessage = Object.values(error.error.errors).join(', ');
          } else {
            this.responseMessage = error.error?.message || this.languageService.t('passwordModal.updateFailed');
          }
        },
      });
    } else {
      this.setPwdForm.markAllAsTouched();
      this.responseMessage = this.languageService.t('passwordModal.completeForm');
    }
  }

  onConfirmPasswordBlur(): void {
    this.confirmPasswordBlurred = true;
  }

  onConfirmPasswordFocus(): void {
    this.confirmPasswordBlurred = false;
  }

  close() {
    this.dialogRef.close();
  }

}
