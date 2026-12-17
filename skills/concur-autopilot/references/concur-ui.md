# Concur pages, URLs and selectors

What `concur.js` relies on, so you can repair it or work by hand when a helper fails. Observed on SAP Concur's NextGen expense UI (`/nui/expense`), 2026-12.

## Stable hooks

Concur tags elements with `data-nuiexp`. They are the same in every UI language, so prefer them over visible text.

- Form fields: `[data-nuiexp="field-<id>"]`, e.g. `field-name`, `field-businessPurpose`, `field-transactionDate`, `field-transactionAmount`, `field-location`. Dropdown parts: `field-<id>__trigger`, searchable input `field-<id>__input`. Custom fields are `field-custom<N>`; their meaning differs by company (read the label).
- Visible texts — option labels, expense type names, messages — follow the user's language and the company's configuration.

## URLs (relative to the Concur host)

| Purpose | URL |
|---|---|
| Home | `/home` |
| New report dialog | `/nui/expense?modal=header&context=new-report` |
| Report | `/nui/expense/reports/<reportId>` |
| Edit report header | `/nui/expense/reports/<reportId>?modal=header&context=report` |
| Expense type picker | `/nui/expense/reports/<reportId>?modal=add-expense&view=create_new_expense` |
| New expense of a type | `/nui/expense/reports/<reportId>/expenses/new?expenseTypeId=<id>` |
| Edit a saved expense | `/nui/expense/reports/<reportId>/expenses/<expenseId>` (on the report page, click the row's `expense-type-cell`) |
| Unattached receipts | `/nui/expense` (expense home, "可用发票" / available receipts) or `/nui/expense/reports/<reportId>/availableReceipts` |

## Pages and the elements used

**Report header dialog** — fields `name`, `businessPurpose`, `reportDate`, `comment`, plus company fields (org unit, cost centre, approver change). Save: `erh-btn-report-header-submit`. A rejected value shows a message dialog (`.sapcnqr-message-dialog`, "必须为 X 提供有效的信息" / "must provide valid information for X"); close it before clicking anything else, it blocks the page.

**Report page** — title `report.title`, status `report-status`, rows in `report-entries-table` (`[role=row]` with `date-cell`, `expense-type-cell`, `vendor-name`, `location-name`, `payment-type-cell`, `approved-amount`), receipt thumbnails `receipt-thumbnail-button-<file name>`; in a narrow window the rows become `report-entries-list` (`[role=listitem]`, type and date in `list-main-cell`, `approved-amount`, footer `report-entries-list-footer`), alerts popover `report-exceptions-popover-button`, submit `reportActionButtons.submitButton` (don't click it without the user's go-ahead).

**Submit flow** (after `reportActionButtons.submitButton`) — summary with the payout amount (continue `erp-btn-summary-footer-submit`), company reminder pages such as paper receipts (continue `erc-btn-continue`), then the user agreement (`accept-and-create-button` / cancel `exp-btn-confirmation-agreement-cancel`). Pages load their content after opening. A submitted report's status changes from 未提交 (e.g. to 等待外部验证).

**Expense type picker** — list `expense-type-list-container`, items `<group>-listItem-<type name>`; groups include "recently used" and numbered categories. Choosing one navigates to the new-expense URL with its `expenseTypeId`.

**Expense form** — fields vary by type; `concur.readForm()` lists them with labels and required flags. Save: `exp-save-expense`; success shows "已保存费用 / Expense saved" and returns to the report. The receipt panel on the right has the file input `upload-receipt` (new expense) and, once a receipt is shown, `erc-inp-upload-file` (adds pages).

**Receipt viewer dialog** (click a thumbnail on the report page) — `receipt-viewer__append` (add pages; its input is `erc-inp-upload-file` inside the dialog), `receipt-viewer__detach`, `erc-btn-close`. Adding pages asks for confirmation ("images can't be separated afterwards"); confirm with the primary button.

## Behaviours worth knowing

- **Dropdowns**: plain ones open on click and list `[role=option]`; searchable ones (city) need text typed into `__input` first. Options often carry a second line of description; `concur.fill` matches by prefix.
- **React inputs** ignore `el.value = x`; `concur.js` uses the native value setter and fires input/change, which Concur accepts (character counters update).
- **Date fields** (input id `<field>-date-input-field-input`, calendar button `<field>-date-input-field-icon`): typed text, even real keystrokes, sometimes shows correctly but isn't committed, and save then fails on the date; once that happens, retyping can duplicate the text. Picking the day in the calendar always commits. Day cells are `button[data-test="YYYY-MM-DD"]`, month arrows `[data-calendar-action="previous-view"|"next-view"]`. In a narrow window the calendar is a modal and the pick counts only after its Done button (`button[data-toolbar-region="end"]`, the non-secondary one). `concur.fill` does this for every date field.
- **Uploads on a new expense** go into the receipt library at once. If the form is then abandoned, the file stays there as an unattached receipt — clean it up with `concur.deleteReceipt` (tile `receipts.receiptTile` → `delete-receipt-button` → confirm `erc-btn-delete-<n>`). Deleting a library copy doesn't touch receipts already attached to expenses.
- **Defaults carry over**: a new expense may come pre-filled with the last city, payment type or receipt kind. `readForm()` shows them; overwrite what doesn't apply.
- **Deleting a report** (`more-report-actions` → 删除报销单 → `nui-btn-delete-report`) moves its uploaded receipts back to the unattached library; delete them there too.
- **Searchable lists hold cities, not every town**: a county-level town or scenic area may be missing; `fill` then lists the visible options in its error.
- **Appending pages to an unsaved expense** doesn't attach them — the file lands in the unattached receipts library. Save first, then append from the report page; the viewer's `erc-inp-upload-file` input is there without clicking "add".
- **Receipt files** accepted: `.png .jpg .jpeg .pdf .tif .tiff`. OCR does not fill fields; enter them yourself.
- **Cookie banner** (TrustArc) blocks clicks until handled; see `sign-in.md`.

## When a helper fails

1. Run `concur.state()` — wrong page, an open dialog, or a message usually explains it.
2. Take a snapshot with the browser tool and find the element by its `data-nuiexp` or label.
3. Do the step with the tool's own click/type, then continue with the helpers.
4. If a `data-nuiexp` name changed, note the new one (SKILL.md step 5).
