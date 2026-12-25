import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, Inject } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  Validators,
  ValidatorFn,
  AbstractControl,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogModule,
} from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { ConfigService } from '../../service/config.service';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { AuthService } from '../../service/auth.service';

@Component({
  selector: 'app-change-pwd',
  standalone: true,
  imports: [
    MatDialogModule,
    CommonModule,
    ReactiveFormsModule,
  ],
  templateUrl: './change-pwd.component.html',
  styleUrl: './change-pwd.component.css',
})
export class ChangePwdComponent {
  changePwdForm: FormGroup;
  responseMessage: string = '';
  confirmPasswordBlurred: boolean = false;
  baseUrl: string;
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<ChangePwdComponent>,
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
    this.changePwdForm = this.fb.group(
      {
        email: [{ value: data.email, disabled: true }],
        oldPassword: ['', Validators.required],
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

    if (this.changePwdForm.valid) {
      const formValue = this.changePwdForm.getRawValue();
      const url = `${this.baseUrl}/auth/changePwd`;
      const body = {
        password: formValue.password,
        oldPassword: formValue.oldPassword,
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
      this.changePwdForm.markAllAsTouched();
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
