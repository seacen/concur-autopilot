# Receipts: find, read, pair

## Where they come from

| Source | How |
|---|---|
| **The user's mailbox** | Search by vendor and by the date window (below). Download only attachments of messages you will claim. |
| **Files the user hands over** | Use them as given; still read each one. |
| **A local folder** | List it, read each file, leave out what falls outside the date window and name each one you left out in the hand-over. |

Keep one working folder per claim, e.g. `claims/<date>-<name>/` in the user's folder (SKILL.md step 1). Give every file a **unique, recognisable name** before uploading — e.g. `didi_<invoice no>.pdf`, `didi_<invoice no>_itinerary.pdf`. Vendors reuse attachment names across emails (two Didi emails both carry `滴滴电子发票A.pdf`), files would overwrite each other, and Concur labels each receipt by its file name, which `concur.openReceipt` uses to find it.

### Searching mail

Use whatever mail access this agent has. Search by vendor words in subject/sender, then filter by the **service date on the receipt**, not the mail date: invoices often arrive days or weeks after the trip, and an old ticket on the same route looks identical. When a candidate falls outside the window, or you find fewer receipts than the user described, ask rather than take the nearest match. If an expected receipt hasn't arrived, enter the rest and list it as pending.

## Reading a receipt: data first, then reading

Extract: service date(s), amount including tax, invoice number, seller, buyer (must be the user's company entity where the country requires it), invoice kind, route/trip details.

1. **Structured data, when the receipt carries it** — read it as data, no interpretation needed. Example: China's fully digital e-invoices (数电发票) often come with an `.xml` twin holding invoice number, date and total. PowerShell reads XML natively (`[xml](Get-Content -Raw -Encoding UTF8 f.xml)`), so this needs no extra software.
2. **Otherwise read the document** with what the agent has — its own PDF/image reader, or `pdftotext` if installed. Layouts differ by vendor and country, and photos of paper receipts are common, so don't write per-vendor parsers; read it like a person would.
3. **Cross-check with arithmetic, not judgement**: the plan's amounts must equal the receipts, multi-trip itineraries must add up to their invoice, and after entry `concur.check(plan)` compares Concur with the plan.

Unpack archives first (PowerShell `Expand-Archive`, macOS `unzip`).

## Pairing and mapping to expenses

- **One expense per invoice.** An invoice covering several trips is one expense: date = first trip, amount = invoice total, from/to = first origin and last destination, the individual trips in the comment.
- **Supporting documents** (a ride itinerary, a hotel folio behind an invoice) are appended to that expense's receipt as extra pages. Match them by amount and date.
- **Transaction date** is when the service happened, not when the invoice was issued.
- **Expense type** follows what was bought, in the company's own list (`concur.expenseTypes()`); the company profile records the usual mapping. When two types could fit (a meal while travelling vs. staff entertainment), choose by the claim's purpose and flag it.
- Fields the receipt doesn't state (city of purchase, attendees): infer from the itinerary when clear, otherwise ask, and list every inference in the hand-over.

## China: common e-invoice senders

| Vendor | Sender | Attachments |
|---|---|---|
| Didi (滴滴出行) | `didifapiao@mailgate.xiaojukeji.com` | 电子发票 + 行程报销单 per invoice (A/B… suffixes) |
| China Railway 12306 | `12306@rails.com.cn` | `attachment.zip` → PDF + OFD per ticket; users may also hand over the PDF directly |
| McDonald's (麦当劳) | `e-invoice@mcd.cn` | PDF + XML |

Chinese invoices: amount incl. tax is 价税合计, buyer is 购买方名称 (发票抬头), 普通发票 vs 专用发票 is the invoice kind.
