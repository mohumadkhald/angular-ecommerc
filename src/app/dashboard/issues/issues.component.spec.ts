import { of } from 'rxjs';
import { Issue } from '../../interface/issue';
import { IssuesComponent } from './issues.component';

describe('IssuesComponent', () => {
  it('updates only the issue returned by the status API', () => {
    const firstIssue: Issue = {
      id: 1,
      title: 'First issue',
      description: 'First description',
      type: 'bug',
      severity: 'low',
      status: 'open',
      userId: 1,
      isRead: false,
      createdAt: '2026-01-01T00:00:00',
    };
    const secondIssue: Issue = { ...firstIssue, id: 2, title: 'Second issue' };
    const updatedIssue: Issue = { ...firstIssue, status: 'resolved' };
    const issueService = {
      updateIssueStatus: jasmine.createSpy().and.returnValue(of(updatedIssue)),
    };
    const toastService = { add: jasmine.createSpy() };
    const languageService = { t: jasmine.createSpy().and.returnValue('Status updated') };
    const component = new IssuesComponent(issueService as any, {} as any, {} as any, toastService as any, languageService as any);
    component.issues = [firstIssue, secondIssue];

    component.updateIssueStatus(firstIssue, 'resolved');

    expect(issueService.updateIssueStatus).toHaveBeenCalledWith(firstIssue.id, 'resolved');
    expect(component.issues.map((issue) => issue.status)).toEqual(['resolved', 'open']);
  });
});