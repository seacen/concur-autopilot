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

- **You can read the user's mail** (a mail skill, an Outlook/Gmail connector, Graph API, IMAP — whatever this agent has): read that message as plain text and pick the sign-in link (observed: `https://www-<dc>.api.concursolutions.com/oauth2/v0/otl_verify?otl=...`). Corporate mail often wraps links in Safe Links (`*.safelinks.protection.outlook.com/?url=...`); unwrap the `url` parameter. Before opening, check its domain is the same as the user's Concur address (e.g. `concursolutions.com`); anything else means stop and tell the user. Open it with the browser tool's navigate/open. With a harness browser the link shows up in the tool call; that's acceptable for a single-use link.
- **You can't read their mail**: ask the user to open the email and paste the link (or code) into the chat; open it yourself. If they prefer, they can paste the link into the visible browser window's address bar. Tell them to copy the link rather than click it: clicking signs in their default browser, which uses up the single-use link while your session stays on the sign-in page.

Don't print the link in messages to the user; it is a sign-in credential until used.

## After sign-in

The home page loads (`/home`). From here use `concur.newReport()` or `concur.openReport(id)`. If a later page bounces back to sign-in, the session expired: repeat the steps above.
