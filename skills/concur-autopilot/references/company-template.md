# <Company> (<country / Concur site name>)

Who this applies to (legal entities, country) and the UI language it was seen in. Date each fact you add; Concur configurations change.

## Access

- Host: `https://<dc>.concursolutions.com`. Sign-in method (SSO, email link, code, password) and where the email comes from.

## Report header

| Field | Notes |
|---|---|
| `<field id>` label | Required? Pre-filled? Characters or formats Concur rejects, and the message it shows. |

## Expense types

| Spend | Type as Concur shows it | expenseTypeId | Required beyond the basics |
|---|---|---|---|
| e.g. taxi | `<group> → <type>` | `<id>` | `<fields>` |

Basics every type has, and custom fields worth knowing (e.g. which `field-custom<N>` holds the invoice number).

## Field values

- Payment types and what each means (personal money vs. corporate card).
- Receipt / invoice status options and which receipts map to which.
- Searchable lists (city, cost centre): how options read, what to do when a place isn't listed.

## Policy alerts seen

- Quote each alert briefly, say whether it is an error or a warning, and what satisfies it.

## Submit

- Pages between Submit and the user agreement, and anything they ask of the user.
