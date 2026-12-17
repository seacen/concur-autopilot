# Entering the claim with concur.js

How to create the report, enter each expense, verify and submit it with the helpers in `scripts/concur.js`. How to send a call or upload a file through your browser tool: `browser-tools.md`. Selectors and Concur's quirks, for when a helper fails: `concur-ui.md`.

## The helpers

Every call returns JSON describing what happened; the ones that wait on the page return it through a Promise. Send the call bare (`concur.report()`): the browser tool waits for the Promise and prints the object, while `JSON.stringify(concur.report())` prints only `{}`. Read the result before the next step; for something visual, such as a receipt's page count or a dialog you don't recognise, take a screenshot rather than guess.

| Call | Does | Returns |
|---|---|---|
| `state()` | Where are we | `page` (`signin` / `home` / `report` / `new-expense` / `expense` / …), `reportId`, open `dialog`, `messages`, `cookieBanner` |
| `readForm()` | Lists the open form's fields | `fields: [{id, label, kind, required, readonly, value}]`, `messages` |
| `fill({id: value, …})` | Fills fields by id, in order: text as given, dropdowns by option prefix, dates (`YYYY-MM-DD`) via the calendar | per-field `{ok, value}` or `{ok:false, error}` |
| `save()` | Saves the open header dialog or expense form | `saved`, plus `messages` naming a rejected field |
| `newReport()` / `openReport(id)` / `newExpense(reportId, typeId)` | Navigate | — (wait, then `state()`) |
| `expenseTypes()` / `pickExpenseType(name)` | Lists the company's types / opens a new expense of one | `{group: [names]}` / `{expenseTypeId, url}` |
| `openReceipt(fileName)` / `confirmAppend()` / `closeReceipt()` | Receipt viewer on the report page, for adding pages | — |
| `report()` | Reads the report | `title, status, total, expenses[]`, `alerts: [{for, messages[]}]` (`for` is the report or one expense, e.g. `费用 - 出租车 - CNY 112.60`) |
| `check([{date, amount}, …])` | Compares the report with the plan by date + amount | `ok, total, missingInReport, notInPlan, withoutReceipt, alerts` |
| `unattachedReceipts()` / `deleteReceipt(fileName)` | On `/nui/expense`: lists receipts not attached to any expense / deletes one | `[{name, info}]` / `{deleted, left}` |
| `submit()` / `acceptAndSubmit()` | Clicks Submit and continues through the summary and reminder pages, stopping at the user agreement or any page it doesn't know / accepts the agreement | `{stopped, agreement \| page, seen[]}` / `{status}` |
| `attachBase64(selector, fileName, b64, mime)` | Upload fallback for tools without a file action | — |

`fill` knows field kinds, not meanings: you choose every value from the labels `readForm()` shows.

## Create the report

`newReport()`, wait for `[data-nuiexp="field-name"]`, `readForm()`, `fill` the name, business purpose and any required company fields, `save()`. Note the `reportId` from `state()`. If the user already has a report for this claim and names it, `openReport(id)` instead.

## Enter each expense

1. **Open the form.** Known type id: `newExpense(reportId, typeId)`. Otherwise, on the report page, `pickExpenseType('<name as Concur shows it>')` opens the form and returns the id; note it for the company profile.
2. **Upload the main receipt** once `[data-nuiexp="field-transactionAmount"]` is there, to `[data-nuiexp="upload-receipt"]`.
3. **Fill.** `readForm()`, then `fill` every required field from the plan and the optional ones you have facts for (from/to, invoice number, a comment listing the trips of a multi-trip invoice). New forms carry defaults from the last expense or the company's setup; check each prefilled value against the receipt (an invoice-type field, say, when the receipt is only an itinerary) and overwrite what doesn't apply. When a field or a policy alert asks for a fact no receipt carries (where a ride started and ended), ask the user for it in the hand-over rather than leave it blank unmentioned. When a searchable list has no match (a small town is often missing from the city list), pick the nearest enclosing city from the options and list it in the hand-over.
4. **Save.** `saved: false` comes with a message naming the field: change the value and save again. The company profile lists rules Concur enforces silently, such as rejected characters.
5. **Extra pages** (a ride itinerary behind its invoice) go on only after saving: on the report page `openReceipt('<main file name>')`, upload to `[role=dialog] [data-nuiexp="erc-inp-upload-file"]`, `confirmAppend()`; the viewer usually closes itself, `closeReceipt()` if it doesn't.

To change a saved expense, click its row's `expense-type-cell` on the report page, then `fill` and `save` as above.

## Verify

- `check(plan)`: every planned row present, nothing extra, every row has a receipt, totals match.
- Open each receipt that should have extra pages and count them.
- Read `alerts`. Errors block submission and must be fixed. Warnings are policy reminders: confirm each one is satisfied or explain it in the hand-over.
- On `/nui/expense`, `unattachedReceipts()` shows files left behind by abandoned forms, and by deleted reports: deleting a report puts its receipts back in this library. `deleteReceipt` the ones you uploaded, and only those.

## Submit, after the user's yes

1. On the report page, `submit()`. It stops at the user agreement (`stopped: 'agreement'`); `seen` holds the pages it passed, including the payout amount.
2. The agreement is a certification in the user's name. Unless they saw its text before saying yes, show it and the payout amount and get their yes to it.
3. `acceptAndSubmit()`, then `report()`: the status should no longer be the draft status.

`stopped: 'unknown page'` means this company adds a page `submit()` doesn't know: read `page` and `buttons`, continue with the browser tool's click if it only informs, ask the user if it asks something of them, and note the page for the company profile.
