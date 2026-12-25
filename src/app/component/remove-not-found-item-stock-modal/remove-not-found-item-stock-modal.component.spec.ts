import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { AuthService } from '../../service/auth.service';
import { ConfigService } from '../../service/config.service';
import { LanguageService } from '../../service/language.service';
import { ToastService } from '../../service/toast.service';

import { RemoveNotFoundItemStockModalComponent } from './remove-not-found-item-stock-modal.component';

describe('RemoveNotFoundItemStockModalComponent', () => {
  let component: RemoveNotFoundItemStockModalComponent;
  let fixture: ComponentFixture<RemoveNotFoundItemStockModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RemoveNotFoundItemStockModalComponent],
      providers: [
        { provide: NgbActiveModal, useValue: { close: jasmine.createSpy('close') } },
        { provide: HttpClient, useValue: { post: jasmine.createSpy('post') } },
        { provide: ToastService, useValue: { add: jasmine.createSpy('add') } },
        { provide: ConfigService, useValue: { getApiUri: () => '/api' } },
        { provide: AuthService, useValue: { getToken: () => 'token' } },
        {
          provide: LanguageService,
          useValue: {
            isRTL: false,
            t: (key: string) => key,
            tWithParams: (key: string) => key,
          },
        },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(RemoveNotFoundItemStockModalComponent);
    component = fixture.componentInstance;
  });

  it('opens before the parent assigns stock issue inputs', () => {
    expect(() => fixture.detectChanges()).not.toThrow();
    expect(component).toBeTruthy();
  });

  it('matches duplicate product titles by product and variation identity', () => {
    const firstItem = { ProductId: 12, productTitle: 'Shared title', size: 'MEDIUM', color: 'red' };
    const matchingItem = { ProductId: 13, productTitle: 'Shared title', size: 'MEDIUM', color: 'blue' };
    const issue = {
      productId: 13,
      title: 'Shared title',
      size: 'MEDIUM',
      color: 'blue',
      requestedQuantity: 3,
      availableQuantity: 1,
    };
    component.productIssues = [issue];
    component.cartItemsWithIssues = [firstItem, matchingItem];
    component.numItems = 3;

    fixture.detectChanges();

    expect(component.getProductForIssue(issue)).toBe(matchingItem);
    expect(component.canOrderWithAvailableStock).toBeTrue();
    expect(component.canOrderWithoutUnavailableItems).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Shared title');
  });
});
