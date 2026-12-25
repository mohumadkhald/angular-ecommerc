import { PaginationComponent } from './pagination.component';

describe('PaginationComponent', () => {
  it('shows the current page when initialized beyond the first visible range', () => {
    const component = new PaginationComponent();
    component.currentPage = 7;
    component.totalPages = Array.from({ length: 10 }, (_, index) => index + 1);

    component.ngOnChanges();

    expect(component.visiblePages).toContain(7);
  });
});