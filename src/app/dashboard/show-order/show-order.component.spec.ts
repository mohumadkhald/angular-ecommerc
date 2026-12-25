import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { LanguageService } from '../../service/language.service';
import { ThemeService } from '../../service/theme.service';
import { ShowOrderComponent } from './show-order.component';

describe('ShowOrderComponent', () => {
  let component: ShowOrderComponent;
  let fixture: ComponentFixture<ShowOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShowOrderComponent],
      providers: [
        { provide: NgbActiveModal, useValue: { close: jasmine.createSpy('close') } },
        { provide: LanguageService, useValue: { t: (key: string) => key, tWithParams: (key: string) => key } },
        { provide: ThemeService, useValue: { mode: 'light', accentColor: '#176b78', accentContrast: '#fff', gradient: 'none' } },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ShowOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the admin translation key for a pending order', () => {
    const languageService = {
      t: jasmine.createSpy('t').and.returnValue('Pending'),
    };
    const orderComponent = new ShowOrderComponent({} as any, languageService as any, {} as any);

    expect(orderComponent.statusLabel('PENDING')).toBe('Pending');
    expect(languageService.t).toHaveBeenCalledWith('adminOrders.pending');
  });

  it('navigates through order products two at a time', () => {
    const orderComponent = new ShowOrderComponent({} as any, {} as any, {} as any);
    orderComponent.order = {
      orderItems: [
        { productName: 'First' },
        { productName: 'Second' },
        { productName: 'Third' },
        { productName: 'Fourth' },
        { productName: 'Fifth' },
      ],
    };

    expect(orderComponent.visibleOrderItems.map(item => item.productName)).toEqual(['First', 'Second']);
    expect(orderComponent.canShowPreviousOrderItems).toBeFalse();
    expect(orderComponent.canShowNextOrderItems).toBeTrue();

    orderComponent.showNextOrderItems();
    expect(orderComponent.visibleOrderItems.map(item => item.productName)).toEqual(['Third', 'Fourth']);

    orderComponent.showNextOrderItems();
    expect(orderComponent.visibleOrderItems.map(item => item.productName)).toEqual(['Fifth']);
    expect(orderComponent.orderItemsRangeStart).toBe(5);
    expect(orderComponent.orderItemsRangeEnd).toBe(5);
    expect(orderComponent.canShowNextOrderItems).toBeFalse();

    orderComponent.showPreviousOrderItems();
    expect(orderComponent.visibleOrderItems.map(item => item.productName)).toEqual(['Third', 'Fourth']);
  });
});
