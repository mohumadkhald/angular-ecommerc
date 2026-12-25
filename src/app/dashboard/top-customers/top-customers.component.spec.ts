import { of } from 'rxjs';
import { CustomerRewardsService } from '../../dashboard-service/customer-rewards.service';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';
import { TopCustomersComponent } from './top-customers.component';

describe('TopCustomersComponent', () => {
  let component: TopCustomersComponent;
  let rewardsService: jasmine.SpyObj<CustomerRewardsService>;

  beforeEach(() => {
    localStorage.removeItem('admin.topCustomers.pageSize');
    rewardsService = jasmine.createSpyObj<CustomerRewardsService>(
      'CustomerRewardsService',
      ['getTopCustomers', 'sendGiftCoupon'],
    );
    rewardsService.getTopCustomers.and.returnValue(of({
      content: [],
      number: 0,
      totalPages: 4,
      totalElements: 35,
    }));

    component = new TopCustomersComponent(
      rewardsService,
      { add: jasmine.createSpy('add') } as unknown as ToastService,
      { t: (key: string) => key } as unknown as LanguageService,
    );
  });

  it('applies a custom page size and reloads from the first page', () => {
    component.currentPage = 2;
    component.customPageSize = 17;

    component.applyCustomPageSize();

    expect(component.pageSize).toBe(17);
    expect(component.currentPage).toBe(0);
    expect(rewardsService.getTopCustomers).toHaveBeenCalledOnceWith(0, 17);
    expect(component.displayedTo).toBe(17);
    expect(localStorage.getItem('admin.topCustomers.pageSize')).toBe('17');
  });

  it('does not request a page size outside the supported range', () => {
    component.customPageSize = 101;

    component.applyCustomPageSize();

    expect(component.pageSize).toBe(20);
    expect(rewardsService.getTopCustomers).not.toHaveBeenCalled();
  });

  it('restores a saved page size before requesting customers', () => {
    localStorage.setItem('admin.topCustomers.pageSize', '7');

    component.ngOnInit();

    expect(component.pageSize).toBe(7);
    expect(component.customPageSize).toBe(7);
    expect(rewardsService.getTopCustomers).toHaveBeenCalledOnceWith(0, 7);
  });

  it('synchronizes and saves the custom field when selecting the current page size', () => {
    component.customPageSize = 17;

    component.setPageSize(20);

    expect(component.customPageSize).toBe(20);
    expect(localStorage.getItem('admin.topCustomers.pageSize')).toBe('20');
    expect(rewardsService.getTopCustomers).not.toHaveBeenCalled();
  });

  it('provides clear translated role labels for admin, seller, and user accounts', () => {
    expect(component.getRoleLabelKey('ADMIN')).toBe('dashboard.rewardsPage.roles.ADMIN');
    expect(component.getRoleLabelKey('SELLER')).toBe('dashboard.rewardsPage.roles.SELLER');
    expect(component.getRoleLabelKey('USER')).toBe('dashboard.rewardsPage.roles.USER');
  });
});