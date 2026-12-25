import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../service/auth.service';
import { ToastService } from '../../service/toast.service';
import { AddProductComponent } from '../add-product/add-product.component';
import { EditUserModalComponent } from '../edit-user-modal/edit-user-modal.component';
import { CapitalizePipe } from '../../pipe/capitalize.pipe';
import { ProductService } from '../../service/product.service';
import { UserService } from '../../service/user.service';
import { LanguageService } from '../../service/language.service';
import { MatDialog } from '@angular/material/dialog';
import { ChangePwdComponent } from '../change-pwd/change-pwd.component';
import { SetFirstPasswordComponent } from '../set-first-password/set-first-password.component';

@Component({
  selector: 'app-profile-seller',
  standalone: true,
  templateUrl: './profile-seller.component.html',
  styleUrl: './profile-seller.component.css',
  imports: [CommonModule, CapitalizePipe],
})
export class ProfileSellerComponent implements OnInit {
  user: any;
  products: any[] = [];
  visibleProducts: any[] = [];
  productsToShow = 4;
  hasMoreProducts = true;
  uploadingPhoto = false;

  @ViewChild('fileInput') fileInput!: ElementRef;

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private router: Router,
    private modalService: NgbModal,
    private dialog: MatDialog,
    public toastService: ToastService,
    private productsService: ProductService,
    public languageService: LanguageService
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadProducts();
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

  loadProducts() {
    this.productsService.getProductsByCreatedBy().subscribe((products) => {
      this.products = products;
      this.visibleProducts = [];
      this.hasMoreProducts = true;
      this.loadMoreProducts();
    });
  }

  loadMoreProducts() {
    const nextProducts = this.products.slice(
      this.visibleProducts.length,
      this.visibleProducts.length + this.productsToShow
    );
    this.visibleProducts = this.visibleProducts.concat(nextProducts);
    this.hasMoreProducts = this.visibleProducts.length < this.products.length;
  }

  showMoreProducts() {
    this.loadMoreProducts();
  }

  openAddProductModal() {
    const modalRef = this.modalService.open(AddProductComponent, {
      size: 'lg',
      centered: true,
      windowClass: 'product-add-modal-window',
    });

    modalRef.result.then(
      (result) => {
        if (result === 'added') {
          this.toastService.add('Product added successfully', 'success');
          this.loadProducts(); // Reload products after adding a new one
        }
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      }
    );
  }

  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      this.uploadImage(file);
    }
  }

  uploadImage(file: File) {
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

  redirectToDetails(id: number) {
    this.router.navigate([`products/seller/${id}`]);
  }
}
