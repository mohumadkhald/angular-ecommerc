import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { ModelFilterComponent } from './model-filter.component';
import { LanguageService } from '../../service/language.service';

describe('ModelFilterComponent', () => {
  let component: ModelFilterComponent;
  let fixture: ComponentFixture<ModelFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModelFilterComponent],
      providers: [
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            categoryTitle: 'All',
            subCategories: [],
            filters: { colors: [], sizes: [] },
            colorOptions: [],
          },
        },
        { provide: MatDialogRef, useValue: { close: jasmine.createSpy('close') } },
        { provide: LanguageService, useValue: { isRTL: false, t: (key: string) => key } },
      ],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ModelFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('applies the discounted-only filter with the other selected criteria', () => {
    component.filters.discountedOnly = true;

    component.applyFilters();

    expect(component.dialogRef.close).toHaveBeenCalledWith(jasmine.objectContaining({
      filters: jasmine.objectContaining({ discountedOnly: true }),
    }));
  });

  it('clears the discounted-only filter when filters are reset', () => {
    component.filters.discountedOnly = true;

    component.resetFilters();

    expect(component.filters.discountedOnly).toBeFalse();
  });
});
