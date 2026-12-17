# Signing in to Concur

Start at the user's Concur address. Check `concur.state()` first: with a persistent profile the user is often already signed in (`page` is `home` or `expense-list`).

## The sign-in page

1. A cookie banner may cover the page and block clicks (`concur.state().cookieBanner` is `true`). Reject non-essential cookies once with the browser tool's own click: "Manage Settings" / "管理设置" → "Reject All Cookies". The buttons sit where page JavaScript can't reach them, so `concur.js` doesn't do this. The choice is remembered in the profile; just closing the banner is not, and it comes back on every page.
2. Type the user's sign-in email into "Username, verified email address, or SSO code", tick "Remember me", press Next. Use real typing (the tool's type/fill action), not `concur.fill` — the sign-in page is a different app.
3. Concur offers the methods the company allows. Typical ones:

| Method | What you do |
|---|---|
| **Single sign-on** (company login page) | The user signs in themselves in the visible window. Wait for them, then continue. |
| **Email link** ("Sign in with an Email Link") | Click it, then get the link from the mailbox (below) and open it in the same browser session. |
| **Email or SMS code** | Get the code (below) and tell the user; they type it into the window. |
| **SAP Concur password** | The user types it. Never ask for it in chat. |

## Getting the link or code from the mailbox

Note the time just before you request the email, then look for mail **from `noreply@concur.com` received after that time** (subject like "Sign-In Request to SAP Concur" / "SAP Concur 的登录请求"). Poll every ~10 s for up to two minutes; the link is valid for one hour and one use.

- **You can read the user's mail** (a mail skill, an Outlook/Gmail connector, Graph API, IMAP — whatever this agent has): use a tool that reads the mailbox of the sign-in email, and read that message as plain text. Check which address each tool is connected to before searching: a personal-mail connector never sees the sign-in mail of a work account. If none reads that mailbox, or a tool that should is signed out, treat it as the next case.
- **You can't read their mail**: ask the user to open the email and paste the link into the chat (a code, they type into the window themselves). Tell them to copy it rather than click it: clicking signs in their default browser, which uses up the single-use link while your session stays on the sign-in page.

Either way, let `concur.signInLink(mailText, concurAddress, true)` pick the link: it unwraps Safe Links, checks the link is on the Concur address's own domain, and opens it in the sign-in tab. Pass the text as a JavaScript string: a backtick template literal keeps its line breaks and quotes as they are; on Windows write the call to a file and pass it with `-CallFile` (see `browser-tools.md`). `link: null` means don't open anything: `no sign-in link` → wrong message or a link wrapper it doesn't know (`hosts` names it), ask the user to paste the link; `not on <domain>` → stop and tell the user, it may be phishing.

Don't print the link in messages to the user; it is a sign-in credential until used.

## After sign-in

The home page loads (`/home`). From here use `concur.newReport()` or `concur.openReport(id)`. If a later page bounces back to sign-in, the session expired: repeat the steps above.
