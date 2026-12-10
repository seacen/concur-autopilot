---
name: concur-autopilot
description: Files expense claims in SAP Concur by driving the web UI. Signs in (email link or code from the user's mailbox), creates the report, enters each expense, uploads the receipts (invoice PDFs, ride itineraries, train tickets), checks totals and policy alerts, and stops for the user's go-ahead before submitting. Use it whenever someone wants to claim, reimburse or expense something in Concur, or says 报销 / 报账 / 填报销单 / 交发票 / Concur 报销 / expense report / file my expenses / claim my taxi and meals, even if they only hand over a pile of invoices or say "go find the receipts in my email". Works on Windows and macOS with nothing installed beyond a browser tool.
---

# Concur Autopilot

Turn what the user spent into a Concur report with every expense entered and every receipt attached, submitted only once the user has reviewed it and said so.

## Ground rules

- **Submit only on the user's yes in this conversation.** Submitting sends the report to approvers, can't be taken back, and ends with the user certifying the claim in their own name.
- **Don't type passwords or one-time codes into the sign-in page.** Reading a code from the user's mail and telling them is fine, and so is opening the one-time sign-in link from their mailbox.
- **Change only what you create in this run.** Leave the user's existing reports, drafts and receipts alone unless they name one.
- **Leave the skill's own files as they are.** They are replaced on every update; what you learn goes to the user's folder (step 5).

## Who does what

`scripts/concur.js` runs in the Concur page and does the mechanical part the same way every time: read a form, fill fields by id, save, read the report, compare it with the plan. It knows nothing about expense types or what a field means. Everything that needs judgment is yours: what to claim, reading receipts, choosing each expense type and field value, and reacting when Concur rejects something. That split is why any expense type and any company's form work without new code.

## Workflow

1. **Know the user.** Their own folder is `~/.concur-autopilot/` (Windows PowerShell `$env:USERPROFILE\.concur-autopilot\`). Read what's there: `me.md` (sign-in email, Concur address, company, usual payment method), the company profile `companies/<company>.md` (expense type ids, field rules and policy alerts of the user's company; a colleague may have handed one over), and `notes.md` (anything else earlier runs learned). Where these differ from the skill's references, they are newer. Ask for anything missing from `me.md` rather than guessing it from other context, and save the answers there.
2. **Plan the claim.** Agree the purpose and the date window: the window decides which receipts belong. Gather and read the receipts (`references/receipts.md`). Without a company profile, plan types from what was bought and settle them in Concur (`expenseTypes()`, `readForm()`, the messages it shows); step 5 starts the profile. Write the claim plan, one row per expense: date, type, vendor, amount, city, invoice number, files. Ask before entering when a judgment changes what is claimed or how much (a receipt that may or may not belong, a missing one, splitting or merging invoices; a receipt dated outside the window is simply left out and named in the hand-over). Judgments that only pick a field value (which of two types fits, a city) don't need to stop you: make them and list them in the hand-over. Corporate-card spend arrives in Concur as card transactions and is attached from there; this skill hasn't been tried on that path, so handle those rows together with the user.
3. **Open Concur.** Choose the browser tool and learn how to run `concur.js` through it (`references/browser-tools.md`), then sign in (`references/sign-in.md`).
4. **Enter and verify.** Create the report, enter each expense with its receipt, then check the report against the plan (`references/filling.md`).
5. **Hand over.** In the user's language: report name and link, a table of the expenses with the total, the receipts attached, the files you left out and why, the remaining alerts, and every judgment call to check. Ask whether to submit; on a yes, submit as `references/filling.md` describes. Then write down what the next run should know, in the user's folder: this company's Concur (expense type ids, field rules, alerts, extra submit pages) in `companies/<company>.md`, starting it from `references/company-template.md` if there is none; anything else (a Concur quirk, a changed selector and what worked instead, a new receipt sender) in `notes.md`. Tell the user what you added, so they can send it to the skill's maintainer and everyone gets it.

When a page doesn't behave as `filling.md` expects, `references/concur-ui.md` has the URLs, selectors and known quirks, and how to finish the step with the browser tool's own clicks. If a selector has changed, work around it for this run and note it (step 5).
