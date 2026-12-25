import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Issue, PaginatedResponse } from '../../interface/issue';
import { IssueService } from '../../service/issue.service';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';

type IssueFilter = 'all' | Issue['status'];

@Component({
  selector: 'app-dashboard-issues',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './issues.component.html',
  styleUrl: './issues.component.css',
})
export class IssuesComponent implements OnInit, OnDestroy {
  readonly statuses: Issue['status'][] = ['open', 'in_progress', 'resolved', 'closed'];
  readonly statusFilters: Array<{ value: IssueFilter; icon: string }> = [
    { value: 'all', icon: 'fa-inbox' },
    { value: 'open', icon: 'fa-envelope-open' },
    { value: 'in_progress', icon: 'fa-spinner' },
    { value: 'resolved', icon: 'fa-circle-check' },
    { value: 'closed', icon: 'fa-circle-xmark' },
  ];
  readonly pageSizeOptions = [10, 20, 50];

  issues: Issue[] = [];
  filterStatus: IssueFilter = 'all';
  page = 0;
  pageSize = 10;
  totalPages = 0;
  totalElements = 0;
  loading = false;
  loadFailed = false;
  updatingIssueIds = new Set<number>();
  private routeSubscription?: Subscription;
  private hasLoaded = false;

  constructor(
    private issueService: IssueService,
    private route: ActivatedRoute,
    private router: Router,
    private toastService: ToastService,
    public languageService: LanguageService,
  ) {}

  ngOnInit(): void {
    this.routeSubscription = this.route.queryParamMap.subscribe((params) => {
      const requestedStatus = params.get('status') as IssueFilter | null;
      const nextStatus: IssueFilter = this.isIssueFilter(requestedStatus) ? requestedStatus : 'all';
      const statusChanged = nextStatus !== this.filterStatus;
      this.filterStatus = nextStatus;
      if (!this.hasLoaded || statusChanged) {
        this.page = 0;
        this.loadIssues();
      }
    });
  }

  ngOnDestroy(): void {
    this.routeSubscription?.unsubscribe();
  }

  private isIssueFilter(value: string | null): value is IssueFilter {
    return value === 'all' || this.statuses.includes(value as Issue['status']);
  }

  setStatusFilter(status: IssueFilter): void {
    if (status === this.filterStatus) return;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: status === 'all' ? null : status },
      queryParamsHandling: 'merge',
    });
  }

  loadIssues(): void {
    this.loading = true;
    this.loadFailed = false;
    this.hasLoaded = true;
    const status = this.filterStatus === 'all' ? undefined : this.filterStatus;
    this.issueService.getAllIssues(this.page, this.pageSize, status).subscribe({
      next: (response: PaginatedResponse<Issue>) => {
        this.issues = response.content || [];
        this.totalPages = response.totalPages || 0;
        this.totalElements = response.totalElements || 0;
        this.loading = false;
      },
      error: () => {
        this.issues = [];
        this.totalPages = 0;
        this.totalElements = 0;
        this.loadFailed = true;
        this.loading = false;
      },
    });
  }

  updateIssueStatus(issue: Issue, value: string): void {
    const status = this.statuses.find((option) => option === value);
    if (!status || status === issue.status || this.updatingIssueIds.has(issue.id)) return;

    this.updatingIssueIds.add(issue.id);
    this.issueService.updateIssueStatus(issue.id, status).subscribe({
      next: (updatedIssue) => {
        this.updatingIssueIds.delete(issue.id);
        this.toastService.add(this.languageService.t('issues.admin.statusUpdated'), 'success');
        if (this.filterStatus !== 'all' && updatedIssue.status !== this.filterStatus) {
          this.loadIssues();
          return;
        }
        this.issues = this.issues.map((currentIssue) =>
          currentIssue.id === updatedIssue.id ? { ...currentIssue, ...updatedIssue } : currentIssue,
        );
      },
      error: () => {
        this.updatingIssueIds.delete(issue.id);
        this.toastService.add(this.languageService.t('issues.admin.statusUpdateFailed'), 'error');
        this.loadIssues();
      },
    });
  }

  changePage(page: number): void {
    if (page < 0 || page >= this.totalPages || page === this.page) return;
    this.page = page;
    this.loadIssues();
  }

  changePageSize(value: string): void {
    const size = Number(value);
    if (!this.pageSizeOptions.includes(size)) return;
    this.pageSize = size;
    this.page = 0;
    this.loadIssues();
  }

  get firstResult(): number {
    return this.totalElements === 0 ? 0 : this.page * this.pageSize + 1;
  }

  get lastResult(): number {
    return Math.min((this.page + 1) * this.pageSize, this.totalElements);
  }

  getStatusLabel(status: string): string {
    return this.languageService.t(`issues.status.${status}`);
  }

  getStatusClass(status: string): string {
    return `status-${status.replace('_', '-')}`;
  }

  getTypeLabel(type: string): string {
    return this.languageService.t(`issues.types.${type}`);
  }

  getSeverityLabel(severity: string): string {
    return this.languageService.t(`issues.severity.${severity}`);
  }

  getSeverityClass(severity: string): string {
    return `severity-${severity}`;
  }
}