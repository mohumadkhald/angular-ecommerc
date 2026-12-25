import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../service/auth.service';
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-edit-user-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './edit-user-modal.component.html',
  styleUrl: './edit-user-modal.component.css',
})
export class EditUserModalComponent implements OnInit {
  @Input() user: any;
  @Output() userUpdated = new EventEmitter<void>();
  originalUser: any;
  userForm!: FormGroup;
  formErrors: Record<string, string> = {};
  errMsg = '';
  saving = false;

  constructor(
    public activeModal: NgbActiveModal,
    private fb: FormBuilder,
    private authService: AuthService,
    public languageService: LanguageService,
  ) {}

  ngOnInit(): void {
    this.originalUser = { ...this.user };
    this.createForm();
  }

  createForm(): void {
    this.userForm = this.fb.group({
      firstName: [
        this.user?.firstName || '',
        [Validators.required, Validators.minLength(3), Validators.pattern(/^\S[^0-9]*$/)],
      ],
      lastName: [
        this.user?.lastName || '',
        [Validators.required, Validators.minLength(3), Validators.pattern(/^\S[^0-9]*$/)],
      ],
      gender: [this.user?.gender?.toLowerCase() || '', Validators.required],
    });
  }

  saveChanges(): void {
    if (this.saving) {
      return;
    }

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.displayValidationErrors();
      return;
    }

    this.saving = true;
    this.errMsg = '';
    const { firstName, lastName, gender } = this.userForm.getRawValue();
    this.authService.updateProfile({ firstName, lastName, gender }).subscribe({
      next: () => {
        this.saving = false;
        this.userUpdated.emit();
        this.activeModal.close('updated');
      },
      error: (error) => {
        this.saving = false;
        if (error.status === 400 && error.error?.violations) {
          this.displayServerErrors(error.error.violations);
        } else {
          this.errMsg =
            error.error?.message || this.languageService.t('editUserModal.updateFailed');
        }
      },
    });
  }

  displayValidationErrors(): void {
    this.formErrors = {};
    for (const field in this.userForm.controls) {
      if (this.userForm.controls[field].invalid) {
        this.formErrors[field] = this.getErrorMessage(field);
      }
    }
  }

  displayServerErrors(violations: any[]): void {
    this.formErrors = {};
    violations.forEach((violation: any) => {
      this.formErrors[violation.fieldName] = violation.message;
    });
  }

  getErrorMessage(field: string): string {
    switch (field) {
      case 'firstName':
      case 'lastName':
        return this.languageService.t('editUserModal.nameInvalid');
      case 'gender':
        return this.languageService.t('editUserModal.genderRequired');
      default:
        return this.languageService.t('editUserModal.fieldRequired');
    }
  }

  close(): void {
    this.activeModal.dismiss('cancel');
  }
}
