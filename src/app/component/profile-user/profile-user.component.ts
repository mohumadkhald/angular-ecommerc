import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { EditUserModalComponent } from '../edit-user-modal/edit-user-modal.component';
import { UserService } from '../../service/user.service';
import { LanguageService } from '../../service/language.service';
import { ChangePwdComponent } from '../change-pwd/change-pwd.component';
import { SetFirstPasswordComponent } from '../set-first-password/set-first-password.component';

@Component({
  selector: 'app-profile-user',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile-user.component.html',
  styleUrl: './profile-user.component.css',
})
export class ProfileUserComponent implements OnInit {
  user: any;
  uploadingPhoto = false;

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  constructor(
    private authService: AuthService,
    private router: Router,
    private modalService: NgbModal,
    private userService: UserService,
    private dialog: MatDialog,
    public toastService: ToastService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
  }

  loadUserProfile(refresh = false) {
    if (this.authService.isLoggedIn()) {
      const profileRequest = refresh ? this.userService.refreshProfile() : this.userService.loadProfile();
      profileRequest.subscribe(
        (response) => {
          this.user = response;
        },
        (error) => {
          console.error('Error loading user profile', error);
        }
      );
    }
  }

  triggerFileInput(): void {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';

    if (file) {
      this.uploadImage(file);
    }
  }

  uploadImage(file: File): void {
    if (this.uploadingPhoto || !this.user) {
      return;
    }

    this.uploadingPhoto = true;
    this.authService.changePhoto(file, this.user.imageUrl || '').subscribe({
      next: (response) => {
        this.uploadingPhoto = false;
        if (!response) {
          this.toastService.add('Image upload failed', 'error');
          return;
        }

        this.toastService.add('Image updated successfully', 'success');
        this.userService.refreshProfile().subscribe((updated) => {
          if (updated) {
            this.user = updated;
          }
        });
      },
      error: () => {
        this.uploadingPhoto = false;
        this.toastService.add('Image upload failed', 'error');
      },
    });
  }

  open(user: any) {
    const modalRef = this.modalService.open(EditUserModalComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'edit-user-modal-window',
    });
    modalRef.componentInstance.user = user;

    modalRef.result
      .then(
        (result) => {
          if (result === 'updated') {
            this.toastService.add('User edit success', 'success');
            this.loadUserProfile(true);
          }
        },
        (reason) => {
          console.log('Modal dismissed:', reason);
        }
      )
      .catch((error) => {
        this.toastService.add('User not Updated', 'error');
      });
  }

  openSetFirstPwd(): void {
    const dialogRef = this.dialog.open(SetFirstPasswordComponent, {
      width: '500px',
      maxWidth: 'calc(100vw - 24px)',
      data: { email: this.user?.email },
      panelClass: 'password-dialog-panel',
    });

    dialogRef.afterClosed().subscribe((passwordSet: boolean) => {
      if (passwordSet) {
        this.loadUserProfile(true);
      }
    });
  }

  openChangePwd(): void {
    this.dialog.open(ChangePwdComponent, {
      width: '500px',
      maxWidth: 'calc(100vw - 24px)',
      data: { email: this.user?.email },
      panelClass: 'password-dialog-panel',
    });
  }

  openOrders(): void {
    this.router.navigate(['/orders']);
  }

  openWishlist(): void {
    this.router.navigate(['/wishlist']);
  }
}
