import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { IssueService } from '../../service/issue.service';
import { ToastService } from '../../service/toast.service';
import { AuthService } from '../../service/auth.service';
import { LanguageService } from '../../service/language.service';
import { Issue } from '../../interface/issue';
import { ReportIssueComponent } from '../report-issue/report-issue.component';

@Component({
  selector: 'app-my-issues',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-issues.component.html',
  styleUrl: './my-issues.component.css',
})
export class MyIssuesComponent implements OnInit, OnDestroy {
  issues: Issue[] = [];
  loading = true;
  page = 0;
  pageSize = 20;
  totalPages = 0;
  openCount = 0;
  inProgressCount = 0;
  resolvedCount = 0;
  linkedIssue: Issue | null = null;
  linkedIssueLoading = false;
  linkedIssueLoadFailed = false;
  private linkedIssueId: number | null = null;
  private routeSubscription?: Subscription;

  filterStatus: 'all' | 'open' | 'in_progress' | 'resolved' | 'closed' = 'all';

  constructor(
    private issueService: IssueService,
    private toastService: ToastService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private modalService: NgbModal,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    this.loadIssues();
    this.loadOpenCount();
    this.routeSubscription = this.route.queryParamMap.subscribe((params) => {
      const rawIssueId = params.get('issueId');
      const issueId = rawIssueId ? Number(rawIssueId) : null;
      if (!Number.isSafeInteger(issueId) || !issueId || issueId < 1) {
        this.linkedIssue = null;
        this.linkedIssueId = null;
        this.linkedIssueLoading = false;
        this.linkedIssueLoadFailed = false;
        return;
      }
      if (issueId !== this.linkedIssueId) this.loadLinkedIssue(issueId);
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  private loadLinkedIssue(issueId: number): void {
    this.linkedIssueId = issueId;
    this.linkedIssue = null;
    this.linkedIssueLoading = true;
    this.linkedIssueLoadFailed = false;
    this.issueService.getMyIssueById(issueId).subscribe({
      next: (issue) => {
        if (this.linkedIssueId !== issueId) return;
        this.linkedIssue = issue;
        this.linkedIssueLoading = false;
      },
      error: () => {
        if (this.linkedIssueId !== issueId) return;
        this.linkedIssueLoading = false;
        this.linkedIssueLoadFailed = true;
      },
    });
  }

  loadIssues() {
    this.loading = true;
    this.issueService.getMyIssues(this.page, this.pageSize).subscribe({
      next: (response) => {
        this.issues = response.content;
        this.totalPages = response.totalPages;
        this.openCount = this.issues.filter((i) => i.status === 'open').length;
        this.inProgressCount = this.issues.filter((i) => i.status === 'in_progress').length;
        this.resolvedCount = this.issues.filter((i) => i.status === 'resolved').length;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastService.add(this.languageService.t('issues.loadFailed'), 'error');
      },
    });
  }

  loadOpenCount() {
    this.issueService.getOpenIssuesCount().subscribe({
      next: (count) => {
        this.openCount = count;
      },
      error: () => {
        // Silent fail - count will be updated when issues load
      },
    });
  }

  get filteredIssues(): Issue[] {
    if (this.filterStatus === 'all') return this.issues;
    return this.issues.filter((i) => i.status === this.filterStatus);
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'open': return 'bg-danger';
      case 'in_progress': return 'bg-warning text-dark';
      case 'resolved': return 'bg-success';
      case 'closed': return 'bg-secondary';
      default: return 'bg-info';
    }
  }

  getStatusLabel(status: string): string {
    return this.languageService.t(`issues.status.${status}`);
  }

  getTypeLabel(type: string): string {
    return this.languageService.t(`issues.types.${type}`);
  }

  getSeverityBadgeClass(severity: string): string {
    switch (severity) {
      case 'low': return 'bg-info';
      case 'medium': return 'bg-warning text-dark';
      case 'high': return 'bg-danger';
      case 'critical': return 'bg-dark';
      default: return 'bg-secondary';
    }
  }

  getSeverityLabel(severity: string): string {
    return this.languageService.t(`issues.severity.${severity}`);
  }

  deleteIssue(issue: Issue) {
    if (!confirm(this.languageService.t('issues.confirmDelete'))) return;

    this.issueService.deleteIssue(issue.id).subscribe({
      next: () => {
        this.issues = this.issues.filter((i) => i.id !== issue.id);
        this.toastService.add(this.languageService.t('issues.deleted'), 'success');
        this.loadOpenCount();
      },
      error: () => {
        this.toastService.add(this.languageService.t('issues.deleteFailed'), 'error');
      },
    });
  }

  previousPage() {
    if (this.page > 0) {
      this.page--;
      this.loadIssues();
    }
  }

  nextPage() {
    if (this.page < this.totalPages - 1) {
      this.page++;
      this.loadIssues();
    }
  }

  reportNew() {
    const modalRef = this.modalService.open(ReportIssueComponent, {
      size: 'lg',
      centered: true,
      scrollable: true,
      backdrop: 'static',
      keyboard: true,
      windowClass: 'issue-report-modal-window',
    });

    modalRef.result.then(
      (result) => {
        if (result === 'submitted') {
          this.page = 0;
          this.loadIssues();
          this.loadOpenCount();
        }
      },
      () => undefined,
    );
  }
}
