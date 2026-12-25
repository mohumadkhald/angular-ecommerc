import { Notification } from '../interface/notification';
import { NotificationDisplayService } from './notification-display.service';
import { LanguageService } from './language.service';

describe('NotificationDisplayService', () => {
  let service: NotificationDisplayService;

  beforeEach(() => {
    const translations: Record<string, string> = {
      'notifications.content.ORDER_CONFIRMED.title': 'Order confirmed',
      'notifications.content.ORDER_CONFIRMED.message': 'Order #{{id}} was placed.',
      'notifications.content.PRODUCT_DISCOUNT.title': 'Product discount',
      'notifications.content.PRODUCT_DISCOUNT.message': 'A discount is available for {{product}}.',
      'notifications.content.product': 'a product',
    };
    const languageService = {
      t: (key: string) => translations[key] ?? key,
      tWithParams: (key: string, params: Record<string, string>) => Object.entries(params)
        .reduce((text, [name, value]) => text.replace(`{{${name}}}`, value), translations[key] ?? key),
    } as LanguageService;
    service = new NotificationDisplayService(languageService);
  });

  it('localizes a notification title and message with its order id', () => {
    const notification: Notification = {
      id: 1,
      title: 'تم تأكيد طلبك',
      message: 'تم إنشاء طلبك بنجاح برقم #42',
      type: 'ORDER_CONFIRMED',
      relatedEntityId: 42,
      isRead: false,
      createdAt: '',
    };

    expect(service.getTitle(notification)).toBe('Order confirmed');
    expect(service.getMessage(notification)).toBe('Order #42 was placed.');
    expect(service.getTarget(notification)).toBe('order');
  });

  it('uses the related product id for a discount notification link', () => {
    const notification: Notification = {
      id: 2,
      title: 'خصم على منتج Sample item',
      message: 'تم تطبيق خصم 10% على منتج Sample item - السعر الجديد 9 جنيه',
      type: 'PRODUCT_DISCOUNT',
      relatedEntityId: 17,
      isRead: false,
      createdAt: '',
    };

    expect(service.getMessage(notification)).toBe('A discount is available for Sample item.');
    expect(service.getProductId(notification)).toBe(17);
    expect(service.getTarget(notification)).toBe('product');
  });
});