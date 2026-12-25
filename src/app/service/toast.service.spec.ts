import { fakeAsync, tick } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { Issue } from '../interface/issue';
import { IssueService } from './issue.service';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;
  let issueService: jasmine.SpyObj<IssueService>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    issueService = jasmine.createSpyObj<IssueService>('IssueService', ['reportAutoError']);
    issueService.reportAutoError.and.returnValue(of({} as Issue));
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['isLoggedIn']);
    service = new ToastService(issueService, authService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('automatically reports error toasts with page and technical details', fakeAsync(() => {
    authService.isLoggedIn.and.returnValue(true);
    const error = new Error('Request timed out');

    service.add('Could not load products', 'error', error);

    expect(issueService.reportAutoError).toHaveBeenCalledWith(jasmine.objectContaining({
      message: 'Could not load products',
      stack: error.stack,
      details: jasmine.stringContaining('Request timed out'),
      url: `${window.location.origin}${window.location.pathname}`,
      browserInfo: jasmine.any(String),
    }));
    tick(8000);
  }));

  it('does not send automatic reports for users who are not logged in', fakeAsync(() => {
    authService.isLoggedIn.and.returnValue(false);

    service.add('Could not load products', 'error');

    expect(issueService.reportAutoError).not.toHaveBeenCalled();
    tick(8000);
  }));

  it('does not report success or warning toasts', fakeAsync(() => {
    authService.isLoggedIn.and.returnValue(true);

    service.add('Saved', 'success');
    service.add('Check your input', 'warning');

    expect(issueService.reportAutoError).not.toHaveBeenCalled();
    tick(12000);
  }));
});