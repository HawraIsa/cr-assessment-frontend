# Implementation Notes


## 1. What I changed

- fixed the change preview so a change in quantity or unit price marks an item as 'changed'.
- updated Approve and Reject so they are available only when the request is pending and the current user has approval permissions.
- fixed the status dropdown so it shows only matching requests(selecting 'ALL' shows all requests).
- updated the details page to load the request when the user clicks a different row.  
- The approval timeline now shows the oldest event first.
- connected Approve & Reject to API.
- Reject requires a reason with at least one non-whitespace character.
- while a decision is being sent, the buttons are diabled and if the call fails, the page keeps the request visible and shows an error.

-

## 2. Component & state model

- The list page shows change requests for the current user.

- The detail page shows one request with its changes and approval history.

- Each page asks API for data and stores the result in its view state so that the HTML knows what to show.

- While the page waits for data, HTML reads that state to show a loading message until data is displayed

- if the api request fails, the page shows an error, or show 'no requests' message when the list comes back empty.


## 3. Invariants I keep


| Invariant                                                                                             | How / where                                                                                        |
|-------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|
| the list shows only requests that match the selected status.                                          | the table uses 'visibleRows'.Selecting 'ALL' shows all requests.                                   |
| the timeline shows the oldest event first                                                             | the 'timeline' sorts a copy of the history by date before showing it                               |
| Approve and Reject are only available when the request is pending and the user has approval permission| 'canApprove' checks both conditions, and 'canReject' uses the same rule                            |
| the user must enter a reason to reject a request                                                      | 'rejectControl' checks the reason, and 'reject()' checks that it is valid before calling the API   |
| Only one decision can be sent at a time from the detail screen                                        | `submitting` disables both buttons, stops either method from sending another call while one is running


## 4. Testing strategy


- I used the existing unit test to check that changing only the quantity marks an item as changed
- I added a component test that selects Pending Approval in the dropdown and checks that only CR-1 appears in the table
- In the browser, I checked the list messages, Retry, timeline order, and which buttons appear for a read-only user. I also checked approval and rejection on CR-1.
- due to the time limit, I did not add new detail component tests. The remaining automated checks cover :
    * Detail page test including testing the diff and total, timeline order, action permission, rejection reason validation, and successful or slow or failed API responses.

## 5. Assumptions


- I treated a rejection reason made up only of spaces as empty.


## 6. Where I used AI

- I used AI to understand the Angular code and work through the bugs.
- AI also helped me draft the list tests. I made the edits and ran the checks myself.

## 7. What I'd improve with more time

- I would finish the automated detail page tests to make the app testing process fully automated to save time.
- I would complete and provide or prepare an extra video demo, with a non-technical language for the client if needed.
- make each request easy to open and highlight the request chosen for a better experience.
- make the timeline easier to read by formatting the date and saperating the action, user and time.
- show the cost before and after for each item so reviewers can see which changes contributed to the total.
- A better UI.
- Show a short decision summary after approval or rejection with who made the decision, when, and the reason if there is one.


