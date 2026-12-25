import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { RouterLink } from '@angular/router';
import { UsersService } from '../../dashboard-service/users.service';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';

@Component({
  selector: 'app-users-details',
  standalone: true,
  imports: [CommonModule, RouterLink, MatProgressSpinner],
  templateUrl: './users-details.component.html',
  styleUrl: './users-details.component.css'
})
export class UsersDetailsComponent implements OnInit {

  @Input() id !: number;
  user: any;
  loading: boolean = true;
  loadError = false;


  constructor(
    private route: ActivatedRoute,
    private usersService: UsersService,
    public languageService: LanguageService,
    private toastService: ToastService,
  ) { }

  ngOnInit(): void {
    const userId = Number(this.route.snapshot.paramMap.get('id') || this.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      this.loading = false;
      this.loadError = true;
      return;
    }
    this.getUserDetails(userId);
  }

  getUserDetails(userId: number): void {
    this.usersService.getUserDetails(userId).subscribe({
      next: (data) => {
        this.user = data;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.loadError = true;
      },
    });
  }

  toggleAccountNonExpired() {
    this.toggleCredential('accountNonExpired', 'accNonExpire');
  }

  toggleAccountNonLocked() {
    this.toggleCredential('accountNonLocked', 'accNonLocked');
  }

  toggleCredentialsNonExpired() {
    this.toggleCredential('credentialsNonExpired', 'credentialNonExpire');
  }

  get credential(): any {
    return this.user?.credential ?? this.user?.credentialDto ?? null;
  }

  get fullName(): string {
    return [this.user?.firstName, this.user?.lastName].filter(Boolean).join(' ')
      || this.user?.email
      || this.languageService.t('users.notAvailable');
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

  private toggleCredential(property: string, requestKey: string): void {
    if (!this.credential || !this.user?.userId) {
      return;
    }
    const previousValue = Boolean(this.credential[property]);
    this.credential[property] = !previousValue;
    this.usersService.updateUserStatus(this.user.userId, { [requestKey]: this.credential[property] })
      .subscribe({
        error: () => {
          this.credential[property] = previousValue;
          this.toastService.add(this.languageService.t('users.statusUpdateFailed'), 'error');
        },
      });
  }
}