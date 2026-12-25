import { CommonModule, NgIf } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import {
  NavigationEnd,
  NavigationStart,
  Router,
  RouterLink,
  RouterModule,
  RouterOutlet,
} from '@angular/router';
import { CookieService } from 'ngx-cookie-service';
import { map, Observable, Subscription, tap } from 'rxjs';
import { ExpiredSessionDialogComponent } from '../component/expired-session-dialog/expired-session-dialog.component';
import { CategoriesService } from '../dashboard-service/categories.service';
import { OrdersService } from '../dashboard-service/orders.service';
import { ProductsService } from '../dashboard-service/products.service';
import { SubCategoriesService } from '../dashboard-service/sub-categories.service';
import { UsersService } from '../dashboard-service/users.service';
import { AuthService } from '../service/auth.service';
import { SidebarComponent } from './sidebar/sidebar.component';
import {
  FaIconLibrary,
  FontAwesomeModule,
} from '@fortawesome/angular-fontawesome';
import { faEye, faEyeSlash, fas } from '@fortawesome/free-solid-svg-icons';
import { Counts, DashboardService } from '../dashboard-service/dashboard.service';
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { AdminService } from '../service/admin.service';
import { DashboardStats } from '../interface/dashboard-stats';
import { LanguageService } from '../service/language.service';
import {
  ThemeGradientColorCount,
  ThemeGradientDirection,
  ThemeGradientTargets,
  ThemeMode,
  ThemePalette,
  ThemeService,
} from '../service/theme.service';

type DashboardPalette = ThemePalette;
type DashboardMode = ThemeMode;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    FontAwesomeModule,
    RouterOutlet,
    RouterLink,
    NgIf,
    SidebarComponent,
    CommonModule,
    RouterModule,
    FormsModule,
    MatProgressSpinner
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  [x: string]: any;
  showStats: boolean = true;
  userCount: number = 0;
  catsCount: number = 0;
  prodsCount: number = 0;
  subCatsCount: any;
  token!: string | null;
  private authSubscription!: Subscription;
  ordersCount: number = 0;
  totalUsers: any;
  categories: any;
  subCats: any;
  products: any;
  orders: any;
  loading: boolean = true;
  adminStats: DashboardStats | null = null;
  adminStatsLoading: boolean = true;
  settingsOpen = false;
  mobileMenuOpen = false;
  dashboardSections = { catalog: true, financial: true };
  refreshIntervalMinutes = 0;
  dashboardPalette: DashboardPalette = 'default';
  dashboardMode: DashboardMode = 'light';
  customThemeColor = '#176b78';
  gradientEnabled = true;
  gradientColorCount: ThemeGradientColorCount = 3;
  gradientDirection: ThemeGradientDirection = 'diagonal';
  gradientTargets: ThemeGradientTargets = { hero: true, sections: false, buttons: false, cards: false, sidebar: false, page: false };
  readonly gradientDirections: Array<{ value: ThemeGradientDirection; label: string }> = [
    { value: 'diagonal', label: 'dashboard.gradientDiagonal' },
    { value: 'horizontal', label: 'dashboard.gradientHorizontal' },
    { value: 'reverseHorizontal', label: 'dashboard.gradientReverseHorizontal' },
    { value: 'vertical', label: 'dashboard.gradientVertical' },
    { value: 'center', label: 'dashboard.gradientCenter' },
  ];
  readonly themePalettes: Array<{ value: DashboardPalette; label: string }> = [
    { value: 'default', label: 'dashboard.themeDefault' },
    { value: 'blue', label: 'dashboard.themeBlue' },
    { value: 'orange', label: 'dashboard.themeOrange' },
    { value: 'red', label: 'dashboard.themeRed' },
    { value: 'green', label: 'dashboard.themeGreen' },
    { value: 'custom', label: 'dashboard.themeCustom' },
  ];
  lastRefreshedAt: Date | null = null;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private readonly preferencesKey = 'adminDashboardPreferences';
  private readonly dashboardSubscriptions = new Subscription();

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
  }

  constructor(
    library: FaIconLibrary,
    private router: Router,
    private authService: AuthService,
    private dialog: MatDialog,
    private dashboardService: DashboardService,
    private adminService: AdminService,
    private ordersService: OrdersService,
    public languageService: LanguageService,
    public themeService: ThemeService,
  ) {
    library.addIcons(faEye, faEyeSlash);
  }


  ngOnInit(): void {
    this.languageService.setDashboardContext(true);
    this.loadDashboardPreferences();
    this.authSubscription = this.authService.isLoggedIn$.subscribe(
      (isLoggedIn) => {
        if (isLoggedIn) {
          this.showStats = this.router.url === '/dashboard';

          this.dashboardSubscriptions.add(this.router.events.subscribe((event) => {
            if (event instanceof NavigationEnd) {
              // Show stats only on /dashboard or root
              this.showStats =
                event.urlAfterRedirects === '/dashboard' ||
                event.urlAfterRedirects === '/';
            }
          }));
          this.dashboardService.loadCounts();
          this.loadAdminStats();
          this.lastRefreshedAt = new Date();

          this.dashboardSubscriptions.add(this.dashboardService.counts$.subscribe((counts: Counts) => {
            this.userCount = counts.users;
            this.subCatsCount = counts.subCategories;
            this.prodsCount = counts.products;
            this.catsCount = counts.categories;
            this.ordersCount = counts.orders;
            this.loading = false;

          }));
        }
      }
    );
  }

  ngOnDestroy(): void {
    this.languageService.setDashboardContext(false);
    this.authSubscription?.unsubscribe();
    this.dashboardSubscriptions.unsubscribe();
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
    }
  }

  showExpiredSessionDialog(message: string): void {
    this.dialog.open(ExpiredSessionDialogComponent, {
      width: '350px',
      height: '200px',
      data: { message: message },
    });
  }


  auth(): boolean {
    return this.authService.isLoggedIn();
  }

  showLastElements = false; // Initially hidden
  showLastUsers = true; // Initially hidden
  showLastCats = true; // Initially hidden
  showLastSubCats = true; // Initially hidden
  showLastProducts = true; // Initially hidden
  showLastOrders = true; // Initially hidden

  toggleVisibility() {
    this.showLastElements = !this.showLastElements;
  }

  toggle(which: string) {
    if (which == 'all') {
      this.showLastElements = !this.showLastElements;
    } else if (which == 'user') {
      this.showLastUsers = !this.showLastUsers;
    } else if (which == 'cat') {
      this.showLastCats = !this.showLastCats;
    } else if (which == 'sub') {
      this.showLastSubCats = !this.showLastSubCats;
    } else if (which == 'product') {
      this.showLastProducts = !this.showLastProducts;
    } else if (which == 'order') {
      this.showLastOrders = !this.showLastOrders;
    }
  }

  loadAdminStats() {
    this.adminService.getDashboardStats().subscribe({
      next: (stats) => {
        this.adminStats = stats;
        this.adminStatsLoading = false;
      },
      error: () => {
        // Fallback: calculate stats from orders
        this.ordersService.getAllOrders().subscribe({
          next: (orders: any[]) => {
            const totalRevenue = orders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);
            const pendingOrders = orders.filter(o => o.status === 'pending').length;
            const completedOrders = orders.filter(o => o.status === 'delivered').length;
            const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;

            this.adminStats = {
              totalUsers: 0,
              totalProducts: 0,
              totalOrders: orders.length,
              totalCategories: 0,
              totalRevenue,
              pendingOrders,
              completedOrders,
              cancelledOrders,
            };
            this.adminStatsLoading = false;
          },
          error: () => {
            this.adminStatsLoading = false;
          },
        });
      },
    });
  }

  isSectionVisible(section: keyof typeof this.dashboardSections): boolean {
    return this.dashboardSections[section];
  }

  saveDashboardPreferences(): void {
    localStorage.setItem(this.preferencesKey, JSON.stringify({
      sections: this.dashboardSections,
      refreshIntervalMinutes: this.refreshIntervalMinutes,
      palette: this.dashboardPalette,
      mode: this.dashboardMode,
      customColor: this.customThemeColor,
      gradientEnabled: this.gradientEnabled,
      gradientColorCount: this.gradientColorCount,
      gradientDirection: this.gradientDirection,
      gradientTargets: this.gradientTargets,
    }));
    this.themeService.setTheme(
      this.dashboardMode,
      this.dashboardPalette,
      this.customThemeColor,
      this.gradientEnabled,
      this.gradientColorCount,
      this.gradientDirection,
      this.gradientTargets,
    );
    this.configureRefreshTimer();
  }

  setDashboardPalette(palette: DashboardPalette): void {
    this.dashboardPalette = palette;
    this.saveDashboardPreferences();
  }

  setDashboardMode(mode: DashboardMode): void {
    this.dashboardMode = mode;
    this.saveDashboardPreferences();
  }

  toggleDashboardMode(): void {
    this.setDashboardMode(this.dashboardMode === 'dark' ? 'light' : 'dark');
  }

  toggleDashboardLanguage(): void {
    this.languageService.setLanguage(this.languageService.currentLanguage === 'ar' ? 'en' : 'ar');
  }

  get dashboardLanguageButtonLabel(): string {
    return this.languageService.currentLanguage === 'ar' ? 'EN' : 'عربي';
  }

  get dashboardLanguageButtonAriaLabel(): string {
    return this.languageService.t(
      this.languageService.currentLanguage === 'ar'
        ? 'dashboardControls.switchToEnglish'
        : 'dashboardControls.switchToArabic',
    );
  }

  setCustomThemeColor(color: string): void {
    if (!/^#[\da-f]{6}$/i.test(color)) return;
    this.customThemeColor = color;
    this.dashboardPalette = 'custom';
    this.saveDashboardPreferences();
  }

  setDashboardGradientColorCount(value: string): void {
    const colorCount = Number(value);
    if (![2, 3, 4].includes(colorCount)) return;
    this.gradientColorCount = colorCount as ThemeGradientColorCount;
    this.saveDashboardPreferences();
  }

  setDashboardGradientDirection(value: string): void {
    const direction = this.gradientDirections.find(option => option.value === value)?.value;
    if (!direction) return;
    this.gradientDirection = direction;
    this.saveDashboardPreferences();
  }

  get allGradientTargetsEnabled(): boolean {
    return Object.values(this.gradientTargets).every(Boolean);
  }

  setAllGradientTargets(enabled: boolean): void {
    this.gradientTargets = {
      hero: enabled,
      sections: enabled,
      buttons: enabled,
      cards: enabled,
      sidebar: enabled,
      page: enabled,
    };
    this.saveDashboardPreferences();
  }

  setRefreshInterval(value: string): void {
    const interval = Number(value);
    this.refreshIntervalMinutes = [0, 1, 5, 15].includes(interval) ? interval : 0;
    this.saveDashboardPreferences();
  }

  refreshDashboard(): void {
    this.dashboardService.loadCounts();
    this.loadAdminStats();
    this.lastRefreshedAt = new Date();
  }

  exportDashboardSummary(): void {
    const rows: Array<Array<string | number>> = [
      [this.languageService.t('dashboard.exportMetric'), this.languageService.t('dashboard.exportValue')],
      [this.languageService.t('dashboard.totalUsers'), this.userCount],
      [this.languageService.t('dashboard.totalCategories'), this.catsCount],
      [this.languageService.t('dashboard.totalSubCategories'), this.subCatsCount ?? 0],
      [this.languageService.t('dashboard.totalProducts'), this.prodsCount],
      [this.languageService.t('dashboard.totalOrders'), this.ordersCount],
      [this.languageService.t('dashboard.totalRevenue'), this.adminStats?.totalRevenue ?? 0],
      [this.languageService.t('dashboard.pendingOrders'), this.adminStats?.pendingOrders ?? 0],
      [this.languageService.t('dashboard.completedOrders'), this.adminStats?.completedOrders ?? 0],
      [this.languageService.t('dashboard.cancelledOrders'), this.adminStats?.cancelledOrders ?? 0],
    ];
    const csv = rows
      .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const file = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'admin-dashboard-summary.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  private loadDashboardPreferences(): void {
    this.dashboardPalette = this.themeService.palette;
    this.dashboardMode = this.themeService.mode;
    this.customThemeColor = this.themeService.customColor;
    this.gradientEnabled = this.themeService.gradientEnabled;
    this.gradientColorCount = this.themeService.gradientColorCount;
    this.gradientDirection = this.themeService.gradientDirection;
    this.gradientTargets = { ...this.themeService.gradientTargets };
    try {
      const saved = localStorage.getItem(this.preferencesKey);
      if (!saved) return;
      const preferences = JSON.parse(saved);
      this.dashboardSections = {
        catalog: preferences.sections?.catalog !== false,
        financial: preferences.sections?.financial !== false,
      };
      const interval = Number(preferences.refreshIntervalMinutes);
      this.refreshIntervalMinutes = [0, 1, 5, 15].includes(interval) ? interval : 0;
      const palettes: DashboardPalette[] = ['default', 'blue', 'orange', 'red', 'green', 'custom'];
      this.dashboardPalette = palettes.includes(preferences.palette) ? preferences.palette : 'default';
      this.dashboardMode = preferences.mode === 'dark' ? 'dark' : 'light';
      if (typeof preferences.customColor === 'string' && /^#[\da-f]{6}$/i.test(preferences.customColor)) {
        this.customThemeColor = preferences.customColor;
      }
      this.gradientEnabled = typeof preferences.gradientEnabled === 'boolean'
        ? preferences.gradientEnabled
        : this.themeService.gradientEnabled;
      const gradientColorCount = Number(preferences.gradientColorCount);
      this.gradientColorCount = [2, 3, 4].includes(gradientColorCount)
        ? gradientColorCount as ThemeGradientColorCount
        : this.themeService.gradientColorCount;
      const gradientDirections: ThemeGradientDirection[] = ['diagonal', 'horizontal', 'reverseHorizontal', 'vertical', 'center'];
      this.gradientDirection = gradientDirections.includes(preferences.gradientDirection)
        ? preferences.gradientDirection
        : this.themeService.gradientDirection;
      const savedTargets = preferences.gradientTargets || {};
      this.gradientTargets = {
        hero: typeof savedTargets.hero === 'boolean' ? savedTargets.hero : this.themeService.gradientTargets.hero,
        sections: typeof savedTargets.sections === 'boolean' ? savedTargets.sections : this.themeService.gradientTargets.sections,
        buttons: typeof savedTargets.buttons === 'boolean' ? savedTargets.buttons : this.themeService.gradientTargets.buttons,
        cards: typeof savedTargets.cards === 'boolean' ? savedTargets.cards : this.themeService.gradientTargets.cards,
        sidebar: typeof savedTargets.sidebar === 'boolean' ? savedTargets.sidebar : this.themeService.gradientTargets.sidebar,
        page: typeof savedTargets.page === 'boolean' ? savedTargets.page : this.themeService.gradientTargets.page,
      };
      this.themeService.setTheme(
        this.dashboardMode,
        this.dashboardPalette,
        this.customThemeColor,
        this.gradientEnabled,
        this.gradientColorCount,
        this.gradientDirection,
        this.gradientTargets,
      );
      this.configureRefreshTimer();
    } catch {
      localStorage.removeItem(this.preferencesKey);
    }
  }

  private configureRefreshTimer(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    if (this.refreshIntervalMinutes > 0) {
      this.refreshTimer = setInterval(
        () => this.refreshDashboard(),
        this.refreshIntervalMinutes * 60 * 1000,
      );
    }
  }

}
