import { CommonModule } from '@angular/common';
import { HttpClient } from "@angular/common/http";
import { Component, Inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators
} from "@angular/forms";
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from "@angular/material/dialog";
import { ToastService } from '../../service/toast.service';
import { ConfigService } from '../../service/config.service';
import { LanguageService } from '../../service/language.service';


@Component({
  selector: 'app-modal-content',
  standalone: true,
  imports: [
    MatDialogModule,
    CommonModule,
    ReactiveFormsModule,
  ],
  templateUrl: './modal-change-pwd.component.html',
  styleUrls: ['./modal-change-pwd.component.css']
})

export class ModalChangePwdComponent {
  changePwdForm: FormGroup;
  responseMessage: string = '';

  confirmPasswordBlurred: boolean = false;
  baseUrl: string;
  saving = false;

  constructor(
    public dialogRef: MatDialogRef<ModalChangePwdComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private fb: FormBuilder,
    private http: HttpClient,
    public toastService: ToastService,
    private configService: ConfigService,
    public languageService: LanguageService,
  ) {
    this.baseUrl = configService.getApiUri();
    this.dialogRef.disableClose = true;
    this.changePwdForm = this.fb.group({
      email: [{ value: data.email, disabled: true }],
      code: ['', Validators.required],
      password: ['', [Validators.required, Validators.pattern('^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z]).{8,}$')]],
      confirmPassword: ['', Validators.required]
    }, { validator: this.passwordMatchValidator });
  }

  passwordMatchValidator: ValidatorFn = (group: AbstractControl): { [key: string]: any } | null => {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password && confirmPassword && password === confirmPassword ? null : { 'mismatch': true };
  };

  onNoClick(): void {
    this.dialogRef.close();
  }

  onOkClick(): void {
    if (this.saving) {
      return;
    }

    if (this.changePwdForm.valid) {
      const formValue = this.changePwdForm.getRawValue();
      const url = `${this.baseUrl}/auth/reset?email=${encodeURIComponent(this.data.email)}`;
      const body = {
        password: formValue.password,
        code: formValue.code
      };

      this.saving = true;
      this.responseMessage = '';
      this.http.post(url, body).subscribe({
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
}
