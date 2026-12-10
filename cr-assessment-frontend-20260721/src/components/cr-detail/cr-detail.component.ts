import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators} from '@angular/forms';
import { CrApiService } from '../../api/cr-api.service';
import { SessionService } from '../../session/session.service';
import { CrDetail, TimelineEntry } from '../../models/cr.models';
import { idle, loading, ViewState } from '../../common/view-state';
import { computeDiff, DiffRow } from '../diff.util';
import { formatMoney } from '../../common/money.util';
/*Added*/
import { canApprovePolicy } from '../../common/permissions';
import { catchError, first } from 'rxjs';

/**
 * Change Request DETAIL page: loads a CR and renders the diff/preview, the approval timeline, and
 * permission-aware Approve/Reject actions. `load`, the diff binding, and the template skeleton are
 * provided; the timeline ordering, permission gating, actions, and reject validation are yours.
 */
@Component({
	selector: 'app-cr-detail',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule],
	templateUrl: './cr-detail.component.html',
}) // changed onInit to onChanges
export class CrDetailComponent implements OnChanges {
	@Input() id!: string;

	state: ViewState<CrDetail> = idle();
	submitting = false;
	actionError?: string;
	
	//rejectControl = new FormControl('', { nonNullable: true });
	// start with an empty rejection reason
	rejectControl = new FormControl('', {
		// keep the value as text when the field is reset
		nonNullable: true,
		validators: [
			// reason cannot be empty
			Validators.required,
			// reason must have at least one character besides whitespace
			Validators.pattern(/\S/),
		],
	});

	constructor(private readonly api: CrApiService, private readonly session: SessionService) { }

	// this was ngOnInit
	ngOnChanges(): void {
		void this.load();
	}

	async load(): Promise<void> {
		this.state = loading();
		this.actionError = undefined;
		try {
			const detail = await this.api.getChangeRequest(this.session.user, this.id);
			this.state = { status: 'loaded', data: detail };
		} catch (err) {
			this.state = { status: 'error', data: null, error: (err as Error).message };
		}
	}

	get detail(): CrDetail | null {
		return this.state.data;
	}

	get diff(): DiffRow[] {
		return this.detail ? computeDiff(this.detail.baselineLineItems, this.detail.proposedLineItems) : [];
	}

	/** Approval timeline, oldest-first. */
	get timeline(): TimelineEntry[] {
		// TODO: return the audit entries ordered chronologically (oldest first).
		// get request history, or an empty list while it loads 
		const entries = this.detail?.audit ?? [];

		// copy the list so that the original list doesnt change
		const sortedEntries = [...entries];

		// put the oldest event first(compare two events at a time)
		return sortedEntries.sort((first, second) => {
			// turn both whole dates into numbers so i can compare them
			const firstTime = Date.parse(first.at);
			const secondTime = Date.parse(second.at);

			// put the earlier event first
			// if it gives a positive num => put first after second
			// if it gives a negative num => put first before second
			return firstTime - secondTime;
		});
		//return this.detail?.audit ?? [];
	}

	/** Whether the current user may approve the loaded CR. */
	get canApprove(): boolean {
		// NOTE: this only looks at the CR status. The UI must also respect the user's permissions.
		return this.detail?.status === 'PENDING_APPROVAL' && canApprovePolicy(this.session.user);
	}

	get canReject(): boolean {
		return this.canApprove; // just use the function of canApprove since it already got the conditions needed
	}

	fmt(amount: number): string {
		return this.detail ? formatMoney(amount, this.detail.currency) : String(amount);
	}

	async approve(): Promise<void> {
		// perform the approve action through the API and reflect the outcome in the view.
		// stop if approval isnt allowed or a dicision already sent
		if (!this.canApprove || this.submitting) {
			return;
		}

		//else..
		const id = this.id;
		this.submitting = true;
		this.actionError = undefined;

		try {
			// send user decision + current time
			const updated = await this.api.approve(this.session.user, id, new Date().toISOString());

			// show updated request if reviewer is still looking at it
			if (this.id === id) {
				this.state = {
					status: 'loaded', data: updated
				};
			}
		} catch (err) {
			// show the err on the request where the action started
			if (this.id === id) {
				this.actionError = (err as Error).message;
			}
		} finally {
			// stop showing the busy state whether the call worked or failed
			this.submitting = false;
		}
	}

	async reject(): Promise<void> {
		// require a valid rejectControl, then perform the reject action through the API and
		//       reflect the outcome in the view.

		// stop if user can't reject, or a dicision is already sent or reason is missing
		if (!this.canReject || this.submitting || this.rejectControl.invalid) {
			return; // leave without calling api
		}

		// else, remember which request the user is rejecting
		const id = this.id;
		// remove spaces at start & end
		const reason = this.rejectControl.value.trim();
		// disable action btns while waiting and clearany errs since last attempt
		this.submitting = true;
		this.actionError = undefined;

		try { // wait for updatde request
			const updated = await this.api.reject(
				this.session.user, // who is rejecting it
				id, // which request is rejected
				new Date().toISOString(), // when its rejected
				reason, // and why
			);

			if (this.id === id) { // if user still has open request
				this.state = { // show updated request
					status: 'loaded', data: updated
				};
				this.rejectControl.reset(); // clear reason box after seccess
			}
		} catch (err) { // if api fails
			if (this.id === id) {
				this.actionError = (err as Error).message;
			}
		} finally { // run this at the end to stop waiting
			this.submitting = false;
		}
	}
}
