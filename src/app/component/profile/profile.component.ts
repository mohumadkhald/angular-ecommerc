import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { ProfileSellerComponent } from '../profile-seller/profile-seller.component';
import { ProfileUserComponent } from '../profile-user/profile-user.component';
import { ToastService } from '../../service/toast.service';
import { ProfileAdminComponent } from '../profile-admin/profile-admin.component';
import { UserService } from '../../service/user.service';
import { Subscription } from 'rxjs';
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { LanguageService } from '../../service/language.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
  imports: [
    ProfileAdminComponent,
    ProfileSellerComponent,
    ProfileUserComponent,
    CommonModule,
    MatProgressSpinner
],
})
export class ProfileComponent implements OnInit, OnDestroy {
  user: any;
  private authSubscription?: Subscription;
  private profileSubscription?: Subscription;
  loading: boolean = true;

  constructor(
    private authService: AuthService,
    private router: Router,
    private toastService: ToastService,
    private userService: UserService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.loading = true;

    this.authSubscription = this.authService.isLoggedIn$.subscribe(
      (isLoggedIn) => {
        if (isLoggedIn) {
          this.loadUserProfile();
        } else {
          this.user = null;
          this.loading = false;
        }
      }
    );
  }

  private loadUserProfile(): void {
    this.loading = true;
    this.profileSubscription?.unsubscribe();
    this.profileSubscription = this.userService.loadProfile().subscribe({
      next: (response) => {
        this.user = response;
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load profile:', err);
        this.toastService.add('Failed to load profile', 'error');
        this.user = null;
        this.loading = false;
      },
    });
  }

  ngOnDestroy(): void {
    this.authSubscription?.unsubscribe();
    this.profileSubscription?.unsubscribe();
  }

  auth() {
    return this.authService.isLoggedIn();
  }

  backToStore(): void {
    this.router.navigate(['/']);
  }
}