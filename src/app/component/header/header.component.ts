import {
  AfterViewInit,
  // CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
  Renderer2,
  ViewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
} from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../service/auth.service';

import { FormsModule } from '@angular/forms';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import {
  defer,
  distinctUntilChanged,
  filter,
  map,
  Observable,
  of,
  Subject,
  Subscription,
  switchMap,
  takeUntil,
} from 'rxjs';
import { CategoryUpdateService } from '../../dashboard-service/category-update.service';
import { CapitalizePipe } from '../../pipe/capitalize.pipe';
import { CartServerService } from '../../service/cart-server.service';
import { CartService } from '../../service/cart.service';
import { CategoryService } from '../../service/category.service';
import { ToastService } from '../../service/toast.service';
import { UserService } from '../../service/user.service';
import { CommonModule } from '@angular/common';
import { NotificationApiService } from '../../service/notification-api.service';
import { CouponNotificationDetails, Notification as StoreNotification } from '../../interface/notification';
import { WishlistService } from '../../service/wishlist.service';
import { LanguageService, SupportedLanguage } from '../../service/language.service';
import { SocketService } from '../../service/socket.service';
import { AddressService, SavedAddress } from '../../service/address.service';
import { AddressMapComponent, MapLocation } from '../address-map/address-map.component';
import { ReportIssueComponent } from '../report-issue/report-issue.component';
import { NotificationDisplayService } from '../../service/notification-display.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    FormsModule,
    CommonModule,
    AddressMapComponent,
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  // schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class HeaderComponent implements OnInit, OnDestroy, AfterViewInit {
  private readonly categoryTranslationKeys: Record<string, string> = {
    electronics: 'electronics',
    'electronic devices': 'electronics',
    fashion: 'fashion',
    apparel: 'clothing',
    clothes: 'clothing',
    clothing: 'clothing',
    men: 'men',
    'mens clothing': 'men',
    'men s clothing': 'men',
    women: 'women',
    'womens clothing': 'women',
    'women s clothing': 'women',
    kids: 'kids',
    'kids clothing': 'kids',
    home: 'home',
    'home and kitchen': 'homeKitchen',
    'home kitchen': 'homeKitchen',
    'home and garden': 'homeGarden',
    books: 'books',
    'sports and outdoors': 'sports',
    sports: 'sports',
    'beauty and personal care': 'beauty',
    beauty: 'beauty',
    'toys and games': 'toys',
    toys: 'toys',
    'health and household': 'health',
    health: 'health',
    automotive: 'automotive',
    'baby products': 'baby',
    baby: 'baby',
    grocery: 'grocery',
    groceries: 'grocery',
    jewelry: 'jewelry',
    jewellery: 'jewelry',
    watches: 'watches',
    shoes: 'shoes',
    footwear: 'shoes',
    accessories: 'accessories',
    'mobile phones': 'mobiles',
    mobiles: 'mobiles',
    smartphones: 'mobiles',
    computers: 'computers',
    appliances: 'appliances',
    furniture: 'furniture',
    'office products': 'office',
    'office supplies': 'office',
    'video games': 'gaming',
    gaming: 'gaming',
    'pet supplies': 'petSupplies',
    outdoor: 'outdoor',
    'tools and home improvement': 'tools',
    'arts and crafts': 'artsAndCrafts',
    luggage: 'luggage',
    'musical instruments': 'music',
    software: 'software',
  };

  @ViewChild('searchContainer', { static: false })
  searchContainer!: ElementRef<HTMLDivElement>;

  @ViewChild('usernameContainer', { static: false })
  usernameContainer!: ElementRef<HTMLDivElement>;

  @ViewChild('categorySelect') selectElement!: ElementRef<HTMLSelectElement>;

  @ViewChild('notificationContainer') notificationContainer?: ElementRef<HTMLElement>;

  selectedCategory: string = 'all';
  searchText: string = '';
  quantity: number = 0;
  username: string = '';
  img: string = '';
  role: string = 'USER';
  loading: boolean = true;
  categories: any[] = [];
  menuVisible = false;
  notificationCount = 0;
  notificationsOpen = false;
  notificationPreview: StoreNotification[] = [];
  notificationsLoading = false;
  notificationsLoadError = false;
  selectedCouponNotification: StoreNotification | null = null;
  couponNotificationDetails: CouponNotificationDetails | null = null;
  couponDetailsLoading = false;
  couponDetailsLoadError = false;
  wishlistCount = 0;
  addressPickerOpen = false;
  addressLoading = false;
  addressLoadError = false;
  addressesLoaded = false;
  addresses: SavedAddress[] = [];
  deletingAddressId: number | null = null;
  selectedAddress: SavedAddress | null = null;
  addAddressFormVisible = false;
  savingAddress = false;
  saveAddressError = false;
  locationSelectionRequired = false;
  selectedLocation: MapLocation | null = null;
  newAddress = { fullAddress: '', city: '', postalCode: '' };
  private addressUserId: number | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private cd: ChangeDetectorRef,
    private authService: AuthService,
    private modalService: NgbModal,
    private userService: UserService,
    private router: Router,
    private route: ActivatedRoute,
    private categoryService: CategoryService,
    private cartServerService: CartServerService,
    private cartService: CartService,
    public toastService: ToastService,
    private renderer: Renderer2,
    private categoryUpdateService: CategoryUpdateService,
    private notificationApiService: NotificationApiService,
    public notificationDisplayService: NotificationDisplayService,
    private wishlistService: WishlistService,
    public languageService: LanguageService,
    private socketService: SocketService,
    private addressService: AddressService,
  ) {}
  count$!: Observable<number>;

  // =============================
  // LIFECYCLE
  // =============================

  ngOnInit(): void {
    this.subscribeToCategoryUpdates();
    this.subscribeToUserState();
    this.loadCategories();
    this.count$ = this.getCountOfItems();
    this.loadNotificationCount();
    this.loadWishlistCount();
    this.subscribeToCountUpdates();
  }

  // تحميل عدد الإشعارات من الـ API
  loadNotificationCount() {
    if (this.authService.isLoggedIn()) {
      this.notificationApiService.getUnreadCount().subscribe({
        next: (count) => {
          this.notificationCount = count;
          this.cd.markForCheck();
        },
        error: () => {
          this.notificationCount = 0;
          this.cd.markForCheck();
        },
      });
    }
  }

  // Subscribe to event-based count updates
  private subscribeToCountUpdates() {
    // Refresh counts when cart changes
    this.cartServerService.cartChanged$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.cartServerService.fetchCount().subscribe();
      });

    // Refresh counts when wishlist changes
    this.wishlistService.wishlistChanged$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadWishlistCount();
      });

    // Refresh counts when notifications change (user actions)
    this.notificationApiService.notificationChanged$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.loadNotificationCount();
        if (this.notificationsOpen) this.loadNotificationPreview();
      });

    // استلام الإشعارات الجديدة عبر WebSocket
    this.socketService.on('notificationCount').pipe(takeUntil(this.destroy$)).subscribe((count: number) => {
      this.notificationCount = count;
      this.cd.markForCheck();
    });

    // استلام إشعار جديد كامل عبر WebSocket
    this.socketService.on('newNotification').pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.loadNotificationCount();
      if (this.notificationsOpen) this.loadNotificationPreview();
    });
  }

  loadWishlistCount() {
    if (this.authService.isLoggedIn()) {
      this.wishlistService.getWishlistCount().subscribe({
        next: (count) => {
          this.wishlistCount = count;
          this.cd.markForCheck();
        },
        error: () => {
          this.wishlistCount = 0;
          this.cd.markForCheck();
        },
      });
    }
  }


  ngAfterViewInit(): void {
    this.initSearchFocus();
    this.initSelectWidth();
  }

  ngOnDestroy(): void {
    this.socketService.off('notificationCount');
    this.socketService.off('newNotification');
    this.destroy$.next();
    this.destroy$.complete();
  }

  // =============================
  // SUBSCRIPTIONS
  // =============================

  private subscribeToUserState(): void {
    // Load profile ONCE per login
    this.authService.isLoggedIn$
      .pipe(
        takeUntil(this.destroy$),
        distinctUntilChanged(),
        filter(Boolean),
        switchMap(() => this.userService.loadProfile()),
      )
      .subscribe((profile) => {
        this.addressUserId = Number(profile?.userId) || null;
        this.selectedAddress = this.addressUserId
          ? this.addressService.getSelectedAddress(this.addressUserId)
          : null;
        this.cd.markForCheck();
      });

    // Reset counts on login/logout
    this.authService.isLoggedIn$
      .pipe(
        takeUntil(this.destroy$),
        distinctUntilChanged(),
      )
      .subscribe((isLoggedIn) => {
        if (isLoggedIn) {
          this.loadNotificationCount();
          this.loadWishlistCount();
          this.cartServerService.fetchCount().subscribe();
          this.socketService.connect();
        } else {
          this.socketService.disconnect();
          this.notificationCount = 0;
          this.notificationPreview = [];
          this.notificationsOpen = false;
          this.wishlistCount = 0;
          this.addressUserId = null;
          this.selectedAddress = null;
          this.addresses = [];
          this.addressesLoaded = false;
          this.cd.markForCheck();
        }
      });

    // Username
    this.userService.username$
      .pipe(takeUntil(this.destroy$))
      .subscribe((username) => {
        this.username = username ?? '';
        this.loading = false;
        this.cd.markForCheck();
      });

    // Image
    this.userService.img$.pipe(takeUntil(this.destroy$)).subscribe((img) => {
      this.img = img ?? '';
    });

    // Role
    this.userService.role$.pipe(takeUntil(this.destroy$)).subscribe((role) => {
      if (role) {
        this.role = role;
        this.authService.saveRole(role);
      }
    });
  }

  private subscribeToCategoryUpdates(): void {
    this.categoryUpdateService.categoryUpdated$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadCategories());
  }

  // =============================
  // UI HELPERS
  // =============================

  private initSearchFocus(): void {
    this.renderer.listen(this.searchContainer.nativeElement, 'mousedown', () =>
      this.renderer.addClass(this.searchContainer.nativeElement, 'focused'),
    );

    this.renderer.listen('document', 'mousedown', (event: MouseEvent) => {
      if (!this.searchContainer.nativeElement.contains(event.target as Node)) {
        this.renderer.removeClass(
          this.searchContainer.nativeElement,
          'focused',
        );
      }
    });
  }

  private initSelectWidth(): void {
    this.selectElement.nativeElement.addEventListener('change', () =>
      this.adjustSelectWidth(),
    );
  }

  adjustSelectWidth(): void {
    const select = this.selectElement.nativeElement;
    const option = select.options[select.selectedIndex];
    if (!option) return;

    const span = document.createElement('span');
    span.style.visibility = 'hidden';
    span.style.whiteSpace = 'nowrap';

    const styles = window.getComputedStyle(select);
    span.style.fontSize = styles.fontSize;
    span.style.fontFamily = styles.fontFamily;
    span.style.fontWeight = styles.fontWeight;
    span.innerText = option.text;

    document.body.appendChild(span);
    select.style.width = `${span.offsetWidth + 40}px`;
    document.body.removeChild(span);
  }

  // =============================
  // DATA
  // =============================

  loadCategories(): void {
    this.categoryService.getAllCategories().subscribe((categories) => {
      this.categories = categories;
    });
  }

  categoryLabel(categoryTitle: string): string {
    if (!this.languageService.isRTL || !categoryTitle) return categoryTitle;

    const normalizedTitle = categoryTitle
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    const translationKey = this.categoryTranslationKeys[normalizedTitle];

    return translationKey
      ? this.languageService.t(`header.categoryNames.${translationKey}`)
      : categoryTitle;
  }

  // =============================
  // ACTIONS
  // =============================

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.userService.clear();
      this.router.navigate(['/auth/login']);
    });
  }

  toggleNotifications(): void {
    this.notificationsOpen = !this.notificationsOpen;
    if (this.notificationsOpen) this.loadNotificationPreview();
  }

  loadNotificationPreview(): void {
    if (!this.authService.isLoggedIn()) return;

    this.notificationsLoading = true;
    this.notificationsLoadError = false;
    this.notificationApiService.getNotifications(0, 20)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.notificationPreview = response?.content ?? [];
          this.notificationsLoading = false;
          this.cd.markForCheck();
        },
        error: () => {
          this.notificationsLoading = false;
          this.notificationsLoadError = true;
          this.cd.markForCheck();
        },
      });
  }

  markNotificationAsRead(notification: StoreNotification): void {
    if (notification.isRead) return;

    this.notificationApiService.markAsRead(notification.id).subscribe({
      next: () => {
        notification.isRead = true;
        this.notificationCount = Math.max(0, this.notificationCount - 1);
        this.cd.markForCheck();
      },
      error: () => this.toastService.add('Failed to mark notification as read', 'error'),
    });
  }

  markAllNotificationsAsRead(): void {
    this.notificationApiService.markAllAsRead().subscribe({
      next: () => {
        this.notificationPreview = this.notificationPreview.map((notification) => ({
          ...notification,
          isRead: true,
        }));
        this.notificationCount = 0;
        this.cd.markForCheck();
      },
      error: () => this.toastService.add('Failed to mark all notifications as read', 'error'),
    });
  }

  deleteNotification(notification: StoreNotification): void {
    this.notificationApiService.deleteNotification(notification.id).subscribe({
      next: () => {
        this.notificationPreview = this.notificationPreview.filter((item) => item.id !== notification.id);
        if (!notification.isRead) this.notificationCount = Math.max(0, this.notificationCount - 1);
        this.cd.markForCheck();
      },
      error: () => this.toastService.add('Failed to delete notification', 'error'),
    });
  }

  isOrderNotification(notification: StoreNotification): boolean {
    return notification.type.startsWith('ORDER_');
  }

  getOrderNotificationId(notification: StoreNotification): number | null {
    if (!this.isOrderNotification(notification)) return null;
    if (Number.isInteger(notification.relatedEntityId) && Number(notification.relatedEntityId) > 0) {
      return Number(notification.relatedEntityId);
    }

    const match = notification.message.match(/#(\d+)/);
    return match ? Number(match[1]) : null;
  }

  openOrderNotification(notification: StoreNotification): void {
    const orderId = this.getOrderNotificationId(notification);
    if (!orderId) return;

    this.markNotificationAsRead(notification);
    this.notificationsOpen = false;
    this.router.navigate(['/orders'], { queryParams: { orderId } });
  }

  isProductNotification(notification: StoreNotification): boolean {
    return this.notificationDisplayService.getProductId(notification) !== null;
  }

  openProductNotification(notification: StoreNotification): void {
    if (!this.isProductNotification(notification)) return;

    this.markNotificationAsRead(notification);
    this.notificationsOpen = false;
    this.router.navigate(['/products', this.notificationDisplayService.getProductId(notification)]);
  }

  openIssueNotification(notification: StoreNotification): void {
    const issueId = this.notificationDisplayService.getIssueId(notification);
    if (!issueId) return;

    this.markNotificationAsRead(notification);
    this.notificationsOpen = false;
    this.router.navigate(['/my-issues'], { queryParams: { issueId } });
  }

  openAllNotifications(): void {
    this.notificationsOpen = false;
    this.router.navigate(['/notifications']);
  }

  isCurrentRoute(path: string): boolean {
    const currentPath = this.router.url.split(/[?#]/, 1)[0];
    return currentPath === path || currentPath.startsWith(`${path}/`);
  }

  isAccountRouteActive(): boolean {
    return this.isCurrentRoute('/user/profile')
      || (this.role === 'ADMIN' && this.isCurrentRoute('/dashboard'));
  }

  openCouponNotification(notification: StoreNotification): void {
    this.selectedCouponNotification = notification;
    this.couponNotificationDetails = null;
    this.couponDetailsLoadError = false;
    this.markNotificationAsRead(notification);
    this.loadCouponNotificationDetails();
  }

  loadCouponNotificationDetails(): void {
    if (!this.selectedCouponNotification?.relatedEntityId) {
      this.couponDetailsLoadError = true;
      return;
    }

    this.couponDetailsLoading = true;
    this.couponDetailsLoadError = false;
    this.notificationApiService.getCouponDetails(this.selectedCouponNotification.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (details) => {
          this.couponNotificationDetails = details;
          this.couponDetailsLoading = false;
          this.cd.markForCheck();
        },
        error: () => {
          this.couponDetailsLoading = false;
          this.couponDetailsLoadError = true;
          this.cd.markForCheck();
        },
      });
  }

  closeCouponNotificationDetails(): void {
    this.selectedCouponNotification = null;
    this.couponNotificationDetails = null;
    this.couponDetailsLoading = false;
    this.couponDetailsLoadError = false;
  }

  copyCouponCode(code: string): void {
    if (!navigator.clipboard) {
      this.toastService.add(this.languageService.t('header.couponCopyFailed'), 'error');
      return;
    }

    navigator.clipboard.writeText(code).then(
      () => this.toastService.add(this.languageService.t('header.couponCopied'), 'success'),
      () => this.toastService.add(this.languageService.t('header.couponCopyFailed'), 'error'),
    );
  }

  @HostListener('document:click', ['$event'])
  closeNotificationsOnOutsideClick(event: MouseEvent): void {
    const target = event.target as Node;
    if (this.notificationsOpen && !this.notificationContainer?.nativeElement.contains(target)) {
      this.notificationsOpen = false;
    }
    if (this.menuVisible && !this.usernameContainer?.nativeElement.contains(target)) {
      this.menuVisible = false;
      this.cd.markForCheck();
    }
  }

  @HostListener('document:keydown.escape')
  closeNotificationsOnEscape(): void {
    this.notificationsOpen = false;
    this.menuVisible = false;
    this.closeCouponNotificationDetails();
  }

  toggleAddressPicker(): void {
    this.addressPickerOpen = !this.addressPickerOpen;
    if (this.addressPickerOpen && this.auth() && !this.addressesLoaded && !this.addressLoading) {
      this.loadSavedAddresses();
    }
  }

  closeAddressPicker(): void {
    this.addressPickerOpen = false;
  }

  toggleAddAddressForm(): void {
    this.addAddressFormVisible = !this.addAddressFormVisible;
    if (this.addAddressFormVisible) {
      this.selectedLocation = null;
      this.locationSelectionRequired = false;
      this.saveAddressError = false;
    }
  }

  setAddressLocation(location: MapLocation): void {
    this.selectedLocation = location;
    this.locationSelectionRequired = false;
    this.saveAddressError = false;
    this.newAddress = {
      fullAddress: location.fullAddress ?? '',
      city: location.city ?? '',
      postalCode: location.postalCode ?? '',
    };
    this.cd.markForCheck();
  }

  loadSavedAddresses(): void {
    this.addressLoading = true;
    this.addressLoadError = false;
    this.userService.loadProfile().pipe(
      switchMap((profile) => {
        this.addressUserId = Number(profile?.userId) || null;
        this.selectedAddress = this.addressUserId
          ? this.addressService.getSelectedAddress(this.addressUserId)
          : null;
        if (!this.addressUserId) {
          return of({ userId: null, addresses: [] as SavedAddress[] });
        }
        return this.addressService.getMyAddresses().pipe(
          map((addresses) => ({ userId: this.addressUserId, addresses })),
        );
      }),
      takeUntil(this.destroy$),
    ).subscribe({
      next: ({ userId, addresses }) => {
        this.addressUserId = userId;
        this.addresses = addresses;
        this.addressLoading = false;
        this.addressesLoaded = true;
        this.addressLoadError = !userId;
        this.cd.markForCheck();
      },
      error: () => {
        this.addressLoading = false;
        this.addressLoadError = true;
        this.cd.markForCheck();
      },
    });
  }

  selectAddress(address: SavedAddress): void {
    this.selectedAddress = address;
    const userId = this.addressUserId || Number(address.userId) || null;
    if (userId) {
      this.addressUserId = userId;
      this.addressService.saveSelectedAddress(userId, address);
    }
    this.closeAddressPicker();
  }

  deleteAddress(address: SavedAddress): void {
    if (this.deletingAddressId !== null
      || !window.confirm(this.languageService.t('header.deleteAddressConfirm'))) {
      return;
    }

    this.deletingAddressId = address.addressId;
    this.addressService.deleteAddress(address.addressId).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.addresses = this.addresses.filter((item) => item.addressId !== address.addressId);
        if (this.selectedAddress?.addressId === address.addressId) {
          this.selectedAddress = this.addresses[0] ?? null;
          const userId = this.addressUserId || Number(address.userId) || null;
          if (userId) {
            if (this.selectedAddress) {
              this.addressService.saveSelectedAddress(userId, this.selectedAddress);
            } else {
              this.addressService.clearSelectedAddress(userId);
            }
          }
        }
        this.deletingAddressId = null;
        this.cd.markForCheck();
      },
      error: () => {
        this.deletingAddressId = null;
        this.toastService.add(this.languageService.t('header.deleteAddressFailed'), 'error');
        this.cd.markForCheck();
      },
    });
  }

  saveAddress(): void {
    const address = {
      fullAddress: this.newAddress.fullAddress.trim(),
      city: this.newAddress.city.trim(),
      postalCode: this.newAddress.postalCode.trim(),
    };
    if (!address.fullAddress || !address.city) {
      this.saveAddressError = true;
      return;
    }
    if (!this.selectedLocation) {
      this.locationSelectionRequired = true;
      return;
    }

    this.savingAddress = true;
    this.saveAddressError = false;
    this.locationSelectionRequired = false;
    this.addressService.saveAddress({
      ...address,
      latitude: this.selectedLocation.latitude,
      longitude: this.selectedLocation.longitude,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (savedAddress) => {
        this.addresses = [savedAddress, ...this.addresses];
        this.newAddress = { fullAddress: '', city: '', postalCode: '' };
        this.selectedLocation = null;
        this.addAddressFormVisible = false;
        this.savingAddress = false;
        this.selectAddress(savedAddress);
      },
      error: () => {
        this.savingAddress = false;
        this.saveAddressError = true;
        this.cd.markForCheck();
      },
    });
  }

  addressLabel(address: SavedAddress): string {
    return [address.fullAddress, address.city, address.postalCode]
      .filter(Boolean)
      .join(', ');
  }

  getCountOfItems(): Observable<number> {
  return this.authService.isLoggedIn$.pipe(
    distinctUntilChanged(),
    switchMap((loggedIn) => {
      if (loggedIn) {
        // Fetch count from server and then listen to changes
        return this.cartServerService.fetchCount().pipe(
          switchMap(() => this.cartServerService.count$)
        );
      } else {
        this.cartService.getCart();
        return this.cartService.count$;
      }
    }),
  );
}


  goToSearchResult(): void {
    const search = this.searchText.trim();
    if (!search) return;

    this.router.navigate(['search'], {
      queryParams: {
        category: this.selectedCategory || 'all',
        search,
        page: 1,
        inStock: true,
        notAvailable: true,
      },
    });
  }

  toggleMenu(visible: boolean): void {
    this.menuVisible = visible;
    this.cd.markForCheck();
  }

  openReportIssue(): void {
    this.menuVisible = false;
    this.modalService.open(ReportIssueComponent, {
      size: 'lg',
      centered: true,
      scrollable: true,
      backdrop: 'static',
      keyboard: true,
      windowClass: 'issue-report-modal-window',
    });
  }

  auth(): boolean {
    return this.authService.isLoggedIn();
  }

  onLanguageChange(lang: string): void {
    this.languageService.setLanguage(lang as SupportedLanguage);
  }
}
