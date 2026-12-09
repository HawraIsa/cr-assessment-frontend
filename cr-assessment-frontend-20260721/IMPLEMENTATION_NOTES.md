# Implementation Notes

> Fill this in as part of your submission. 1–2 pages, bullet points are fine. Delete these
> instructions before submitting.

## 1. What I changed

* Task 1:
    - FAILED test 1 : fixed a bug in the change request preview where an item showed as *unchanged* even when its quantity changed.

    The frontend was only comparing unit prices, so i updated it to compare quantities too. Now, for the same SKU, a change in either price or quantity marks the item as changed, so reviewers can see whats being proposed.

    the change at : 
        src/components/diff.util.ts

    - FAILED test 2 : the page showed *Aprrove* button to read-only users because it only checked whether the request was waiting for approval. 

    I added a permission check(after importing the permission policy), so that the button is disabled for any other user than the approver who have approval permission.

    the change at : 
        src/components/cr-detail/cr-detail.component.ts

-

## 2. Component & state model

- The list page shows change requests for the current user.

- The detail page shows one request with its changes and approval history.

- Each page asks API for data and stores the result in its view state so that the HTML knows what to show.

- While the page wait, HTML reads that state to show a loading message until data is displayed, and if the request fails, it shows an error., or show no requests message when there no requests.


## 3. Invariants I keep
<!-- Which properties the UI guarantees, and where in the component/template each is enforced. -->

| Invariant | How / where |
|---|---|

## 4. Testing strategy
<!-- What you tested (component/DOM vs pure) and why; what you deliberately skipped given the budget. -->

-

## 5. Assumptions
<!-- Where the requirements left room for interpretation, the calls you made and why. -->

-

## 6. Where I used AI
-

## 7. What I'd improve with more time
-
