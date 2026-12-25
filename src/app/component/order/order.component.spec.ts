import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { OrderComponent } from './order.component';
import { AuthService } from '../../service/auth.service';
import { OrdersService } from '../../service/orders.service';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';

describe('OrderComponent', () => {
  let component: OrderComponent;
  let fixture: ComponentFixture<OrderComponent>;
  let ordersService: jasmine.SpyObj<OrdersService>;
  let authService: jasmine.SpyObj<AuthService>;
  let toastService: jasmine.SpyObj<ToastService>;
  let queryParamMap: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeEach(async () => {
    ordersService = jasmine.createSpyObj<OrdersService>('OrdersService', ['getUserOrders', 'getUserOrderById', 'cancelUserOrder']);
    ordersService.getUserOrders.and.returnValue(of({ content: [], totalPages: 3 }));
    ordersService.getUserOrderById.and.returnValue(of({ id: 42 }));
    ordersService.cancelUserOrder.and.returnValue(of(undefined));
    queryParamMap = new BehaviorSubject(convertToParamMap({}));
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['isLoggedIn'], { isLoggedIn$: of(true) });
    authService.isLoggedIn.and.returnValue(true);
    toastService = jasmine.createSpyObj<ToastService>('ToastService', ['add']);
    const languageService = {
      isRTL: false,
      t: (key: string) => key,
      tWithParams: (key: string) => key,
    };

    await TestBed.configureTestingModule({
      imports: [OrderComponent],
      providers: [
        { provide: OrdersService, useValue: ordersService },
        { provide: ActivatedRoute, useValue: { queryParamMap: queryParamMap.asObservable() } },
        { provide: AuthService, useValue: authService },
        { provide: LanguageService, useValue: languageService },
        { provide: ToastService, useValue: toastService },
      ],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(OrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(ordersService.getUserOrders).toHaveBeenCalledOnceWith(undefined, 0, 10);
  });

  it('loads the selected status from the first page', () => {
    component.selectStatus('PENDING');

    expect(ordersService.getUserOrders).toHaveBeenCalledWith('PENDING', 0, 10);
  });

  it('loads the requested page', () => {
    component.goToPage(1);

    expect(ordersService.getUserOrders).toHaveBeenCalledWith(undefined, 1, 10);
  });

  it('loads and focuses the specific order named in the notification link', () => {
    queryParamMap.next(convertToParamMap({ orderId: '42' }));

    expect(ordersService.getUserOrderById).toHaveBeenCalledOnceWith(42);
    expect(component.focusedOrderId).toBe(42);
    expect(component.orders).toEqual([{ id: 42 }]);
  });

  it('shows one order item at a time and cycles through the items', () => {
    const order = {
      id: 21,
      orderItems: [{ productName: 'First product' }, { productName: 'Second product' }],
    };
    component.orders = [order];
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.order-item-row').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.product-order-info h3').textContent.trim()).toBe('First product');

    fixture.nativeElement.querySelector('.order-item-next').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.product-order-info h3').textContent.trim()).toBe('Second product');

    fixture.nativeElement.querySelector('.order-item-next').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.product-order-info h3').textContent.trim()).toBe('First product');
  });

  it('keeps the selected item independent for each order', () => {
    const firstOrder = { id: 21, orderItems: [{ productName: 'First A' }, { productName: 'Second A' }] };
    const secondOrder = { id: 22, orderItems: [{ productName: 'First B' }, { productName: 'Second B' }] };

    component.showNextOrderItem(firstOrder);

    expect(component.getCurrentOrderItem(firstOrder).productName).toBe('Second A');
    expect(component.getCurrentOrderItem(secondOrder).productName).toBe('First B');
  });

  it('cancels a pending order and refreshes the list', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    const order = { id: 12, status: 'PENDING' };

    component.cancelOrder(order);

    expect(ordersService.cancelUserOrder).toHaveBeenCalledOnceWith(12);
    expect(ordersService.getUserOrders).toHaveBeenCalledTimes(2);
    expect(toastService.add).toHaveBeenCalledWith('orders.cancelSuccess', 'success');
  });

  it('does not cancel orders outside the pending state', () => {
    component.cancelOrder({ id: 12, status: 'SHIPPED' });

    expect(ordersService.cancelUserOrder).not.toHaveBeenCalled();
  });
});
