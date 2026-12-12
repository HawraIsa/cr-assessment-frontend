import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CrListComponent } from './cr-list.component';
import { SessionService } from '../../session/session.service';
import { users } from '../../api/fixtures';
import { ReqUser } from '../../models/cr.models';
import { CrApiService } from '../../api/cr-api.service';

const flush = () => new Promise((r) => setTimeout(r, 0));

async function render(user: ReqUser): Promise<ComponentFixture<CrListComponent>> {
	TestBed.configureTestingModule({
		imports: [CrListComponent],
		providers: [{ provide: SessionService, useValue: { user } }],
	});
	await TestBed.compileComponents();
	const fixture = TestBed.createComponent(CrListComponent);
	fixture.detectChanges(); // ngOnInit -> load()
	await flush(); // let the mock API resolve
	fixture.detectChanges(); // render the loaded/empty state
	return fixture;
}

describe('CrListComponent', () => {
	// check that the approver see all 3 requests
	it('renders a row per change request in the user org', async () => {
		const fixture = await render(users.approver);
		expect(fixture.nativeElement.querySelectorAll('.cr-list__row').length).toBe(3); // org-alpha: CR-1, CR-2, CR-3
	});

	// check that the list shows a msg when there r no requests
	it('shows the empty state when the org has no change requests', async () => {
		const fixture = await render({ id: 'x', orgCode: 'org-empty', policies: ['cr_r_o'] });
		expect(fixture.nativeElement.querySelector('.cr-list__empty')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('.cr-list__table')).toBeNull();
	});

	// check that selecting Pending Approval leaves only CR-1 in the table
	it('shows only pending requests when Pending Approval is selected', async () => {
		// open the list as the approver and wait for the requests to load
		const fixture = await render(users.approver);

		// find the Status dropdown on the page
		const dropdown = fixture.nativeElement.querySelector('.cr-list__filter') as HTMLSelectElement;

		// choose Pending Approval
		dropdown.value = 'PENDING_APPROVAL';

		// tell Angular the dropdown choice changed
		dropdown.dispatchEvent(new Event('change'));

		// let Angular update what the page shows
		fixture.detectChanges();

		// find the rows still visible in the table
		const rows = fixture.nativeElement.querySelectorAll('.cr-list__row');

		// check that only one row is visible
		expect(rows.length).toBe(1);

		// check that the visible row is CR-1
		expect(rows[0].textContent).toContain('CR-1');
	});

	// check that the page show loading, err msgs and retry brings back the rows
	it('shows a loading message and lets the user retry after an error', async () => {
		// open the list as the approver
		const fixture = await render(users.approver);

		// make the next API call fail
		TestBed.inject(CrApiService).failNext = true;

		// start loading again & save the promise so we can wait for it later
		const load = fixture.componentInstance.load();

		// update the page while the list is still loading
		fixture.detectChanges();

		// find the loading msg
		const loading = fixture.nativeElement.querySelector('.cr-list__loading');

		// check that the message says the list is loading
		expect(loading?.textContent).toContain('Loading change requests');

		// wait for the list to finish handling the failed call
		await load;

		// update page to display err
		fixture.detectChanges();

		// find err box
		const error = fixture.nativeElement.querySelector('.cr-list__error');

		// check if the box show a network err
		expect(error?.textContent).toContain('Network error');

		// click Retry btn
		error.querySelector('button').click();

		// give api the time to answer the Retry
		await flush();

		// update page with returned requests
		fixture.detectChanges();

		// find all rows in the table
		const rows = fixture.nativeElement.querySelectorAll('.cr-list__row');

		// check that all rows came back(3)
		expect(rows.length).toBe(3);
	});
});
