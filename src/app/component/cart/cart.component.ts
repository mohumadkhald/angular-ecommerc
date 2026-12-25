// cart.component.ts
import { CommonModule, NgFor } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { defer, map, Observable, of, Subscription, switchMap } from 'rxjs';
import { CartItem } from '../../interface/cat';
import { AuthService } from '../../service/auth.service';
import { CartServerService } from '../../service/cart-server.service';
import { CartService } from '../../service/cart.service';
import { ToastService } from '../../service/toast.service';
import { CouponService } from '../../service/coupon.service';
import { CouponValidation } from '../../interface/coupon';
import { AddressModalComponent } from '../address-modal/address-modal.component';
import { RemoveNotFoundItemStockModalComponent } from '../remove-not-found-item-stock-modal/remove-not-found-item-stock-modal.component';
import { ConfigService } from '../../service/config.service';
import { CapitalizePipe } from '../../pipe/capitalize.pipe';
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { LanguageService } from '../../service/language.service';
import { AddressService, SavedAddress } from '../../service/address.service';

@Component({
  standalone: true,
  imports: [
    NgFor,
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    CapitalizePipe,
    MatProgressSpinner,
    FormsModule
  ],
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.css'],
})
export class CartComponent implements OnInit, OnDestroy {
  cartItems: { product: any }[] = [];
  totalprice: number = 0;
  counter: number = 0;
  cartItems1: any[] = []; // Replace with actual CartItem type
  private authSubscription!: Subscription;
  paymentForm!: FormGroup;
  addressForm!: FormGroup;
  shipping: number = 20;
  apiUrl: string;
  cardVendor!: string;
  totalpriceDiscounted: number = 0;
  showCheckoutModal: boolean = false;
  count$!: Observable<number>;
  count: number = 0;
  loading: boolean = true;
  couponCode: string = '';
  couponValidation: CouponValidation | null = null;
  couponError: string = '';
  couponApplied: boolean = false;
  private couponValidatedSubtotal: number | null = null;
  savedAddresses: SavedAddress[] = [];
  selectedSavedAddress: SavedAddress | null = null;
  showAddressSelectionModal = false;
  savedAddressesLoading = false;
  savedAddressesLoadError = false;
  deletingAddressId: number | null = null;

  constructor(
    private cartService: CartService,
    private authService: AuthService,
    private cartServerService: CartServerService,
    public toastService: ToastService,
    private router: Router,
    private dialog: MatDialog,
    private modalService: NgbModal,
    private fb: FormBuilder,
    private http: HttpClient,
    private configService: ConfigService,
    private couponService: CouponService,
    public languageService: LanguageService,
    private addressService: AddressService,
  ) {
    this.apiUrl = configService.getApiUri();
  }

  ngOnInit(): void {
    this.count$ = this.getCountOfItems();
    this.count$.subscribe((value) => (this.count = value ?? 0));

    this.addressForm = this.fb.group({
      street: ['', Validators.required],
      city: [null, Validators.required],
      state: [''],
      postalCode: ['', Validators.required],
      country: [''],
    });

    this.paymentForm = this.fb.group({
      cardHolderName: ['', Validators.required], // Required field for cardholder's name
      cardNumber: [
        '',
        [
          Validators.required, // Card number is required
          this.cardValidator(this.luhn, this.cardName), // Custom validator for additional card validation (e.g., Luhn algorithm)
        ],
      ],
      expirationDate: ['', [Validators.required, expirationDateValidator()]], // Required field for expiration date
      cvv: ['', [Validators.required, Validators.pattern(/^\d{3}$/)]], // Required field for CVV, must be 3 digits
    });

    this.loadSavedAddresses();
  }

  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }
  previousValue = '';

  onExpInput(event: any) {
    const input = event.target;
    let value: string = input.value;

    // Remove all non-digit characters
    let digits = value.replace(/\D/g, '');

    // Limit to 4 digits (MMYY)
    if (digits.length > 4) {
      digits = digits.substring(0, 4);
    }

    // Auto-insert slash only if typing forward
    let newValue = digits;
    const cursorPos = input.selectionStart || 0;
    const isDeleting =
      digits.length < this.previousValue.replace(/\D/g, '').length;

    if (!isDeleting && digits.length > 2) {
      newValue = digits.substring(0, 2) + '/' + digits.substring(2);
    } else if (!isDeleting && digits.length === 2 && !value.includes('/')) {
      newValue = digits + '/';
    }

    input.value = newValue;
    this.paymentForm
      .get('expirationDate')
      ?.setValue(newValue, { emitEvent: false });

    // Set cursor after slash if just inserted
    let newCursorPos = cursorPos;
    if (!isDeleting && digits.length === 2 && cursorPos === 2) {
      newCursorPos = 3;
    }

    input.setSelectionRange(newCursorPos, newCursorPos);
    this.previousValue = newValue;
  }

  private loadCartItems(): void {
    this.cartServerService.getCart().subscribe((items) => {
      this.cartItems1 = items;
      this.updateTotalPrice(); // recalculates without extra requests
      this.loading = false;
    });
  }

  private updateTotalPrice(): void {
    if (this.auth()) {
      this.totalprice = this.cartServerService.getTotalPrice();
      this.totalpriceDiscounted =
        this.cartServerService.getTotalDiscountedPrice();
    } else {
      this.totalprice = this.cartService.getTotalPrice();
      this.totalpriceDiscounted = this.cartService.getTotalDiscountedPrice();
    }

    if (this.couponApplied && this.couponValidatedSubtotal !== null
      && Math.abs(this.totalpriceDiscounted - this.couponValidatedSubtotal) > 0.005) {
      this.clearCouponState();
    }
  }

  increaseQuantity(itemId: number): void {
    if (this.auth()) {
      this.cartServerService.increaseQuantity(itemId).subscribe(() => {
        this.loadCartItems(); // <---- ALWAYS refresh here
        console.log('Increased item ID:', this.cartItems1);
      });
    } else {
      this.cartService.increaseQuantity(itemId);
      console.log('Increased item ID:', this.cartItems);
      this.cartItems = this.cartService.getCart();
      this.updateTotalPrice();
    }
  }

  decreaseQuantity(item: CartItem): void {
    if (this.auth()) {
      this.cartServerService
        .decreaseQuantity(item.itemID, item.quantity)
        .subscribe(() => {
          this.loadCartItems();
        });
    } else {
      this.cartService.decreaseQuantity(item);
      this.cartItems = this.cartService.getCart();
      this.updateTotalPrice();
    }
  }

  removeItem(item: CartItem): void {
    this.cartServerService.deleteItem(item.itemID).subscribe(() => {
      this.loadCartItems();
    });
  }

  removeFromCart(product: any): void {
    this.cartService.removeFromCart(product);
    this.cartItems = this.cartService.getCart();
    this.updateTotalPrice();
  }

  getCountOfItems(): any {
    if (this.authService.isLoggedIn()) {
      this.loadCartItems();
      return this.cartServerService.count$;
    }

    // LOCAL CART
    this.cartItems = this.cartService.getCart(); // ensure cart is loaded
    this.updateTotalPrice();
    this.loading = false;
    return this.cartService.count$;
  }
  clearCart(): void {
    if (this.auth()) {
      this.cartServerService.clearCart();
      this.loadCartItems();
    }
    this.cartService.clearCart();
    this.updateTotalPrice();
    this.cartItems = this.cartService.getCart();
  }

  auth(): boolean {
    return this.authService.isLoggedIn();
  }

  loadSavedAddresses(): void {
    if (!this.auth()) {
      this.savedAddresses = [];
      this.selectedSavedAddress = null;
      return;
    }

    this.savedAddressesLoading = true;
    this.savedAddressesLoadError = false;
    this.addressService.getMyAddresses().subscribe({
      next: (addresses) => {
        this.savedAddresses = addresses ?? [];
        this.savedAddressesLoading = false;

        const userId = this.savedAddresses.find((address) => address.userId)?.userId;
        const previouslySelected = userId
          ? this.addressService.getSelectedAddress(userId)
          : null;
        this.selectedSavedAddress = this.savedAddresses.find(
          (address) => address.addressId === previouslySelected?.addressId,
        ) ?? this.savedAddresses[0] ?? null;

        if (this.selectedSavedAddress) {
          this.selectSavedAddress(this.selectedSavedAddress);
        }
      },
      error: () => {
        this.savedAddressesLoading = false;
        this.savedAddressesLoadError = true;
      },
    });
  }

  selectSavedAddress(address: SavedAddress): void {
    this.selectedSavedAddress = address;
    this.addressForm.patchValue({
      street: address.fullAddress,
      city: address.city,
      state: '',
      postalCode: address.postalCode ?? '',
      country: '',
    });

    if (address.userId) {
      this.addressService.saveSelectedAddress(address.userId, address);
    }
  }

  openAddressSelectionModal(): void {
    this.showAddressSelectionModal = true;
  }

  closeAddressSelectionModal(): void {
    this.showAddressSelectionModal = false;
  }

  chooseSavedAddress(address: SavedAddress): void {
    this.selectSavedAddress(address);
    this.closeAddressSelectionModal();
  }

  deleteSavedAddress(address: SavedAddress): void {
    if (this.deletingAddressId !== null
      || !window.confirm(this.languageService.t('header.deleteAddressConfirm'))) {
      return;
    }

    this.deletingAddressId = address.addressId;
    this.addressService.deleteAddress(address.addressId).subscribe({
      next: () => {
        this.savedAddresses = this.savedAddresses.filter((item) => item.addressId !== address.addressId);
        if (this.selectedSavedAddress?.addressId === address.addressId) {
          this.selectedSavedAddress = this.savedAddresses[0] ?? null;
          if (this.selectedSavedAddress) {
            this.selectSavedAddress(this.selectedSavedAddress);
          } else {
            this.addressService.clearSelectedAddress(address.userId);
            this.addressForm.patchValue({ street: '', city: '', postalCode: '', state: '', country: '' });
          }
        }
        this.deletingAddressId = null;
      },
      error: () => {
        this.deletingAddressId = null;
        this.toastService.add(this.languageService.t('header.deleteAddressFailed'), 'error');
      },
    });
  }

  // removeToast(): void {
  //   this.toastService.remove();
  // }

  openAddressModal() {
    const modalRef = this.modalService.open(AddressModalComponent, {
      size: 'lg',
      centered: true,
      backdrop: 'static', // Prevent closing when clicking outside
      keyboard: false, // Prevent closing with the Esc key
    });

    modalRef.result.then(
      (result) => {
        console.log('Address saved:', result);
        this.addressForm.setValue(result);
        console.log('addressForm', this.addressForm);
        this.submitOrder();
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      },
    );
  }

  handleCheckout(): void {
    if (this.addressForm.valid) {
      // Address form is valid, proceed with order submission
      this.submitOrder();
    } else {
      // Address form is not valid, open the address modal
      this.showCheckoutModal = false;
      this.openAddressModal();
    }
  }

  submitOrder() {
    if (this.paymentForm.valid && this.addressForm.valid) {
      const order = {
        paymentInfo: this.paymentForm.value,
        address: this.addressForm.value,
        couponCode: this.couponApplied ? this.couponCode.trim() : null,
      };
      const token = this.authService.getToken();
      const headers = new HttpHeaders({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      });
      this.http.post(`${this.apiUrl}/orders`, order, { headers }).subscribe(

        (response) => {
          // console.log('Order submitted successfully', response);
          this.loadCartItems();
          this.toastService.add('Order Success', 'success');
        },
        (error) => {
          console.log('Error submitting order', error);
          const errors = error?.error?.errors;
          if (errors) {
            this.handleOrderError(errors);
            return;
          }

          const message = error?.error?.message || 'Unable to submit order';
          if (this.couponApplied) {
            this.couponApplied = false;
            this.couponValidation = null;
            this.couponValidatedSubtotal = null;
            this.couponError = message;
          }
          this.toastService.add(message, 'error');
        },
      );
    }
  }

  private handleOrderError(errors: any) {
    const productIssues = Object.entries(errors).map(([key, details]: [string, any]) => ({
      ...details,
      title: details.productTitle || key,
    }));

    const cartItemsWithIssues = this.cartItems1.filter((item) =>
      productIssues.some((issue) => this.cartItemMatchesStockIssue(item, issue)),
    );

    this.openNotFoundStockModal(
      cartItemsWithIssues,
      productIssues,
      this.paymentForm.value,
      this.addressForm.value,
    );
  }

  private cartItemMatchesStockIssue(item: any, issue: any): boolean {
    if (issue.productId !== undefined && issue.productId !== null) {
      const sameProduct = Number(item.ProductId ?? item.productId) === Number(issue.productId);
      const sameSize = !issue.size || String(item.size).toLowerCase() === String(issue.size).toLowerCase();
      const sameColor = !issue.color || String(item.color).toLowerCase() === String(issue.color).toLowerCase();
      return sameProduct && sameSize && sameColor;
    }

    return item.productTitle === issue.title;
  }

  openNotFoundStockModal(
    cartItemsWithIssues: any[],
    productIssues: any[],
    paymentInfo: any,
    address: any,
  ) {
    const modalRef = this.modalService.open(
      RemoveNotFoundItemStockModalComponent,
      {
        size: 'lg',
        centered: true,
        backdrop: 'static', // Prevent closing when clicking outside
        keyboard: false, // Prevent closing with the Esc key
      },
    );

    modalRef.componentInstance.productIssues = productIssues;
    modalRef.componentInstance.cartItemsWithIssues = cartItemsWithIssues;
    modalRef.componentInstance.paymentInfo = paymentInfo;
    modalRef.componentInstance.address = address;
    modalRef.componentInstance.couponCode = this.couponApplied ? this.couponCode.trim() : null;
    modalRef.componentInstance.numItems = this.cartItems1.length;

    modalRef.result.then(
      (result) => {
        console.log('Dialog was closed', result);
        this.loadCartItems();
      },
      (reason) => {
        console.log('Modal dismissed:', reason);
      },
    );
  }

  luhn(input: string): boolean {
    let notAllowed = '-';
    let creditNumber = input
      .split('')
      .filter((num) => notAllowed.indexOf(num) < 0);

    let len = creditNumber.length;
    let revCredit = creditNumber.reverse();

    let firstNums: number[] = [];
    let otherNums: number[] = [];

    for (let i = 0; i < revCredit.length; i++) {
      const digit = Number(revCredit[i]); // Convert string to number
      if (i % 2 === 0) {
        firstNums.push(digit);
      } else {
        otherNums.push(Math.floor((digit * 2) / 10) + ((digit * 2) % 10));
      }
    }

    let totalSum = 0;
    if (firstNums && otherNums) {
      let firstSum = firstNums.reduce((p, c) => p + c, 0);
      let otherSum = otherNums.reduce((p, c) => p + c, 0);
      totalSum = firstSum + otherSum;
    }
    return totalSum % 10 === 0;
  }

  cardName(cardNum: string): string {
    let notAllowed = '-';
    let creditNumber = cardNum
      .split('')
      .filter((num) => notAllowed.indexOf(num) < 0);
    let len = creditNumber.length;

    if (creditNumber[0] == '4' && (len === 13 || len === 16)) {
      return 'Visa';
    } else if (
      len === 15 &&
      Number(creditNumber[0]) === 3 &&
      (creditNumber[1] === '4' || creditNumber[1] === '7')
    ) {
      return 'American Express';
    } else if (
      len === 16 &&
      Number(creditNumber[0]) === 5 &&
      Number(creditNumber[1]) >= 1 &&
      Number(creditNumber[1]) <= 5
    ) {
      return 'MasterCard';
    } else {
      return 'Invalid';
    }
  }

  openCheckoutModal() {
    this.showCheckoutModal = true;
  }
  closeCheckoutModal() {
    this.showCheckoutModal = false;
  }

  applyCoupon() {
    const code = this.couponCode.trim();
    if (!code) {
      this.couponError = 'Please enter a coupon code';
      return;
    }

    this.couponCode = code;
    this.couponService.validateCoupon(code, this.totalpriceDiscounted).subscribe({
      next: (validation) => {
        if (validation.isValid) {
          this.couponValidation = validation;
          this.couponApplied = true;
          this.couponValidatedSubtotal = this.totalpriceDiscounted;
          this.couponError = '';
          this.toastService.add('Coupon applied successfully!', 'success');
        } else {
          this.couponValidation = validation;
          this.couponApplied = false;
          this.couponValidatedSubtotal = null;
          this.couponError = validation.message;
          this.toastService.add(validation.message, 'error');
        }
      },
      error: () => {
        this.couponValidation = null;
        this.couponApplied = false;
        this.couponValidatedSubtotal = null;
        this.couponError = 'Failed to validate coupon';
        this.toastService.add('Failed to validate coupon', 'error');
      },
    });
  }

  removeCoupon() {
    this.clearCouponState();
    this.toastService.add('Coupon removed', 'success');
  }

  private clearCouponState(): void {
    this.couponCode = '';
    this.couponValidation = null;
    this.couponApplied = false;
    this.couponError = '';
    this.couponValidatedSubtotal = null;
  }

  getFinalTotal(): number {
    if (this.couponApplied && this.couponValidation) {
      return this.couponValidation.finalTotal;
    }
    return this.totalpriceDiscounted;
  }

  onCardNumberInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, ''); // Remove non-digit characters

    // Group digits into sets of 4 and join with hyphens
    value = value.replace(/(.{4})/g, '$1-').trim();

    // Remove trailing hyphen if the value ends with one
    if (value.endsWith('-')) {
      value = value.slice(0, -1);
    }

    // Set the formatted value back to the input field
    input.value = value;

    // Update the form control value without resetting validation
    this.paymentForm.get('cardNumber')?.setValue(value, { emitEvent: false });
  }

  cardValidator(
    luhnFunc: (input: string) => boolean,
    cardNameFunc: (cardNum: string) => string,
  ): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const cardNumber = control.value;
      if (!cardNumber) {
        return null; // Don't validate if there's no input
      }

      const isValidCard = luhnFunc(cardNumber); // Use the passed luhn function
      const cardVendor = cardNameFunc(cardNumber); // Use the passed cardName function
      this.cardVendor = this.cardName(cardNumber);

      if (!isValidCard) {
        return { invalidCard: true }; // Custom error key
      }

      if (cardVendor === 'Invalid') {
        return { invalidVendor: true }; // Custom error key
      }

      return null; // Valid card
    };
  }
}
function expirationDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;

    if (!value) return null; // required validator will handle empty

    // Match MM/YY format
    const regex = /^(0[1-9]|1[0-2])\/(\d{2}|\d{4})$/;
    if (!regex.test(value)) return { invalidFormat: true };

    // Split month/year
    const [monthStr, yearStr] = value.split('/');
    const month = parseInt(monthStr, 10);
    let year = parseInt(yearStr, 10);

    // If year is two digits, convert to 4 digits
    if (year < 100) {
      const currentYear = new Date().getFullYear();
      const prefix = Math.floor(currentYear / 100) * 100; // e.g., 2000
      year += prefix;
    }

    const now = new Date();
    const expiration = new Date(year, month - 1, 1); // set to first day of month

    // Expiration must be >= current month
    if (expiration < new Date(now.getFullYear(), now.getMonth(), 1)) {
      return { expired: true };
    }

    return null; // valid
  };
}
