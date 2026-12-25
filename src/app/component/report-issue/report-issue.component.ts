import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { IssueService } from '../../service/issue.service';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { IssueReport } from '../../interface/issue';

@Component({
  selector: 'app-report-issue',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './report-issue.component.html',
  styleUrl: './report-issue.component.css',
})
export class ReportIssueComponent implements OnInit {
  issueForm!: FormGroup;
  submitting = false;
  previewUrl: string | null = null;

  issueTypes = [
    { value: 'bug', labelKey: 'issues.types.bug' },
    { value: 'feature', labelKey: 'issues.types.feature' },
    { value: 'complaint', labelKey: 'issues.types.complaint' },
    { value: 'other', labelKey: 'issues.types.other' },
  ];

  severities = [
    { value: 'low', labelKey: 'issues.severity.low' },
    { value: 'medium', labelKey: 'issues.severity.medium' },
    { value: 'high', labelKey: 'issues.severity.high' },
    { value: 'critical', labelKey: 'issues.severity.critical' },
  ];

  constructor(
    private fb: FormBuilder,
    private issueService: IssueService,
    private toastService: ToastService,
    public activeModal: NgbActiveModal,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.issueForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]],
      description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
      type: ['bug', Validators.required],
      severity: ['medium', Validators.required],
      userEmail: [''],
      screenshot: [null],
    });
  }

  get title() { return this.issueForm.get('title'); }
  get description() { return this.issueForm.get('description'); }
  get type() { return this.issueForm.get('type'); }
  get severity() { return this.issueForm.get('severity'); }
  get userEmail() { return this.issueForm.get('userEmail'); }
  get screenshot() { return this.issueForm.get('screenshot'); }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.toastService.add(this.languageService.t('issues.fileTooLarge'), 'error');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.toastService.add(this.languageService.t('issues.invalidFileType'), 'error');
        return;
      }

      this.screenshot?.setValue(file);

      // Create preview URL
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removePreview(): void {
    this.previewUrl = null;
    this.screenshot?.setValue(null);
  }

  onSubmit(): void {
    if (this.issueForm.invalid) {
      this.issueForm.markAllAsTouched();
      this.toastService.add(this.languageService.t('issues.fillRequired'), 'error');
      return;
    }

    this.submitting = true;
    const formValue = this.issueForm.value;

    const report: IssueReport = {
      title: formValue.title,
      description: formValue.description,
      type: formValue.type,
      severity: formValue.severity,
      userEmail: formValue.userEmail || undefined,
      screenshot: formValue.screenshot || null,
      pageUrl: typeof window !== 'undefined' ? window.location.href : undefined,
    };

    this.issueService.reportIssue(report).subscribe({
      next: () => {
        this.toastService.add(this.languageService.t('issues.reportSuccess'), 'success');
        this.submitting = false;
        this.activeModal.close('submitted');
      },
      error: (err) => {
        console.error('Failed to report issue:', err);
        this.toastService.add(this.languageService.t('issues.reportFailed'), 'error');
        this.submitting = false;
      },
    });
  }

  onCancel(): void {
    this.activeModal.dismiss('cancelled');
  }
}
