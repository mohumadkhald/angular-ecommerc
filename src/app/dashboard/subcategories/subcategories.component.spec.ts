import { of } from 'rxjs';
import { SubcategoriesComponent } from './subcategories.component';

describe('SubcategoriesComponent', () => {
  it('deletes a subcategory using its own id and removes it from the list', () => {
    const subCategoryService = {
      deleteSubCategory: jasmine.createSpy().and.returnValue(of({})),
    };
    const toastService = { add: jasmine.createSpy() };
    const languageService = { t: (key: string) => key };
    const component = new SubcategoriesComponent(
      subCategoryService as any,
      {} as any,
      {} as any,
      toastService as any,
      languageService as any,
    );
    component.subCategories = [{ id: 17, categoryId: 4, name: 'Accessories' }];
    spyOn(window, 'confirm').and.returnValue(true);

    component.deleteSubCategory(17);

    expect(subCategoryService.deleteSubCategory).toHaveBeenCalledOnceWith(17);
    expect(component.subCategories).toEqual([]);
    expect(toastService.add).toHaveBeenCalledWith('catalogAdmin.subCategoryDeleted', 'success');
  });
});