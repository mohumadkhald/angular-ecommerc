import { Component } from '@angular/core';
import { MatDialog, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ModalChangePwdComponent } from '../modal-change-pwd/modal-change-pwd.component';
import { ConfigService } from '../../service/config.service';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-modal-send-reset-password',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    ReactiveFormsModule,
  ],
  templateUrl: './modal-send-reset-password.component.html',
  styleUrls: ['./modal-send-reset-password.component.css']
})
export class ModalSendResetPasswordComponent {
  emailForm: FormGroup;
  responseMessage: string = '';
  loading: boolean = false;
  submitted: boolean = false;

  emailPattern = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$';
  baseUrl: string;

  constructor(
    public dialogRef: MatDialogRef<ModalSendResetPasswordComponent>,
    private fb: FormBuilder,
    private http: HttpClient,
    private dialog: MatDialog,
    private configService: ConfigService,
    public languageService: LanguageService,
  ) {
    this.baseUrl = configService.getApiUri();
    this.dialogRef.disableClose = true;
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.pattern(this.emailPattern)]]
    });
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  onOkClick(): void {
    this.submitted = true;

    if (this.loading) {
      return;
    }

    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const email = this.emailForm.get('email')?.value;
    const url = `${this.baseUrl}/auth/send-reset?email=${encodeURIComponent(email)}`;
    this.responseMessage = '';
    this.http.post(url, {}).subscribe({
      next: () => {
        this.loading = false;
        this.dialogRef.afterClosed().subscribe(() => this.openChangePwdModal(email));
        this.dialogRef.close();
      },
      error: (error) => {
        this.loading = false;
        this.responseMessage = error.error?.message || this.languageService.t('passwordModal.sendFailed');
      },
    });
  }

  openChangePwdModal(email: string): void {
    const dialogRef = this.dialog.open(ModalChangePwdComponent, {
      width: '500px',
      maxWidth: 'calc(100vw - 24px)',
      data: { email: email, name: 'Change Password' },
      panelClass: 'password-dialog-panel',
    });
  }
}
