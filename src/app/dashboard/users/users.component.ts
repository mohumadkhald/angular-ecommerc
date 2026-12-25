import { NgFor, NgIf } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { UsersService } from '../../dashboard-service/users.service';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { LanguageService } from '../../service/language.service';
import { AddUserComponent } from '../add-user/add-user.component';
import { debounceTime, distinctUntilChanged, Subject, Subscription } from 'rxjs';
import { MatProgressSpinner } from "@angular/material/progress-spinner";

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [NgFor, NgIf, MatProgressSpinner],
  templateUrl: './users.component.html',
  styleUrl: './users.component.css',
})
export class UsersComponent implements OnInit, OnDestroy {
  users: any[] = [];
  searchTerm = '';
  currentPage = 1;
  totalPages = 0;
  private authSubscription?: Subscription;
  private searchSubscription?: Subscription;
  private searchChanges = new Subject<string>();
  loading: boolean = true;
  loadError = false;
  deletingUserId: number | null = null;

  constructor(
    private router: Router,
    private usersService: UsersService,
    private authService: AuthService,
    private modalService: NgbModal,
    public toastService: ToastService,
    public languageService: LanguageService,
  ) { }

  ngOnInit(): void {
    this.searchSubscription = this.searchChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
    ).subscribe(() => {
      this.currentPage = 1;
      this.fetchUsers(0);
    });

    this.authSubscription = this.authService.isLoggedIn$.subscribe(
      (isLoggedIn) => {
        if (isLoggedIn) {
          this.fetchUsers(this.currentPage - 1);
        } else {
          this.loading = false;
        }
      }
    );
  }
  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
    this.searchSubscription?.unsubscribe();
    this.searchChanges.complete();
  }

  onSearchInput(searchTerm: string): void {
    this.searchTerm = searchTerm;
    this.searchChanges.next(searchTerm.trim());
  }

  fetchUsers(page: number = this.currentPage - 1, pageSize: number = 10): void {
    this.loading = true;
    this.loadError = false;
    this.usersService.getUsers(page, pageSize, this.searchTerm.trim()).subscribe({
      next: (res) => {
        this.users = Array.isArray(res?.content) ? res.content : [];
        this.totalPages = Math.max(0, Number(res?.totalPages) || 0);
        this.currentPage = page + 1;
        this.loading = false;
      },
      error: () => {
        this.users = [];
        this.totalPages = 0;
        this.loadError = true;
        this.loading = false;
      },
    });
  }
  deleteUser(userId: number): void {
    if (confirm(this.languageService.t('users.confirmDelete'))) {
      this.deletingUserId = userId;
      this.usersService.deleteUser(userId).subscribe({
        next: () => {
          this.users = this.users.filter((user) => (user.id ?? user.userId) !== userId);
          this.toastService.add(this.languageService.t('users.deleted'), 'success');
          this.deletingUserId = null;
          if (this.users.length === 0 && this.currentPage > 1) {
            this.currentPage--;
            this.fetchUsers(this.currentPage - 1);
          }
        },
        error: () => {
          this.deletingUserId = null;
          this.toastService.add(this.languageService.t('users.deleteFailed'), 'error');
        },
      });
    }
  }

  detailsUser(userId: number): void {
    this.router.navigate(['/dashboard/users', userId]);
  }

  open() {
    const modalRef = this.modalService.open(AddUserComponent, {
      size: 'lg',
      centered: true,
    });

    modalRef.componentInstance.userAdded.subscribe(() => {
      this.fetchUsers(this.currentPage - 1); // Refresh the users list
    });

    modalRef.result.then(
      (result) => {
        if (result === 'added') {
          this.toastService.add(this.languageService.t('users.added'), 'success');
        }
      },
      (reason) => { }
    );
  }


  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.currentPage) {
      this.currentPage = page;
      this.fetchUsers(this.currentPage - 1);
    }
  }

  get paginationItems(): Array<number | 'ellipsis'> {
    if (this.totalPages <= 7) {
      return Array.from({ length: this.totalPages }, (_, index) => index + 1);
    }

    if (this.currentPage <= 4) {
      return [1, 2, 3, 4, 5, 'ellipsis', this.totalPages];
    }

    if (this.currentPage >= this.totalPages - 3) {
      return [1, 'ellipsis', this.totalPages - 4, this.totalPages - 3, this.totalPages - 2, this.totalPages - 1, this.totalPages];
    }

    return [1, 'ellipsis', this.currentPage - 1, this.currentPage, this.currentPage + 1, 'ellipsis', this.totalPages];
  }

  changePageItem(item: number | 'ellipsis'): void {
    if (typeof item === 'number') {
      this.changePage(item);
    }
  }

  displayName(user: any): string {
    const fullName = [user?.firstName || user?.firstname, user?.lastName || user?.lastname]
      .filter(Boolean)
      .join(' ');
    return fullName || user?.username || user?.email || '—';
  }

  isEmailVerified(user: any): boolean {
    return Boolean(user?.emailVerified ?? user?.verify);
  }

  roleLabel(role: string | null | undefined): string {
    const normalizedRole = String(role || '').toUpperCase().replace(/^ROLE_/, '');
    const roleKeys: Record<string, string> = {
      ADMIN: 'users.roles.admin',
      USER: 'users.roles.customer',
      SELLER: 'users.roles.seller',
    };
    return roleKeys[normalizedRole]
      ? this.languageService.t(roleKeys[normalizedRole])
      : role || this.languageService.t('users.notAvailable');
  }

  auth(): boolean {
    return this.authService.isLoggedIn();
  }
}
