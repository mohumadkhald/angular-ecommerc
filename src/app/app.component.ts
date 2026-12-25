import { Component } from '@angular/core';
import {
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { FooterComponent } from './component/footer/footer.component';
import { HeaderComponent } from './component/header/header.component';
import { AuthComponent } from './component/auth/auth.component';
import { ToastService } from './service/toast.service';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs';
import { BackendEventsService } from './service/backend-events.service';
import { NotificationService } from './service/notification.service';
import { ThemeService } from './service/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  imports: [
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    CommonModule,
  ],
})
export class AppComponent {
  title = 'commerce-frontend';
  isDashboardRoute = false;
  constructor(
    public toastService: ToastService,
    private router: Router,
    private backendEvents: BackendEventsService,
    private notificationService: NotificationService,
    public themeService: ThemeService,
  ) {}
  ngOnInit() {
    this.themeService.initialize();
    this.backendEvents.listenToBackendStatus();
    this.isDashboardRoute = this.router.url.startsWith('/dashboard');
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.isDashboardRoute = this.router.url.startsWith('/dashboard');
      });

  }
  notify() {
    this.notificationService.showNotification(
      'Hello  👋',
      'This is your first desktop notification!'
    );
    console.log('Notification sent');
  }

}
