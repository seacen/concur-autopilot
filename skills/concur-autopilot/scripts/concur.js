// concur.js — SAP Concur (NextGen UI, /nui/expense) page helpers.
//
// Runs inside the Concur page through any browser tool's "evaluate JavaScript"
// (agent-browser, Claude in Chrome javascript_tool, a built-in browser's JS
// tool). Needs nothing installed on the host machine.
//
// Usage: load this file into the page (agent-browser --init-script, or paste it
// into the JS tool), then evaluate ONE call expression, e.g. concur.report()
// Every call returns a plain JSON-serialisable object (async calls return a Promise).
//
// Elements are located by Concur's data-nuiexp attributes ("field-<id>" for form
// fields), which do not change with the UI language. Option texts, expense type
// names and messages ARE localised: pass them as the user's Concur shows them.

(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const nx = (name) => `[data-nuiexp="${name}"]`;
  const text = (el) => (el ? el.innerText.trim() : '');
  // offsetParent is null for position:fixed dialogs, so measure boxes instead.
  const visible = (el) => !!(el && el.getClientRects().length > 0);

  async function waitFor(fn, timeout = 15000, step = 200) {
    const t0 = Date.now();
    for (;;) {
      const v = fn();
      if (v) return v;
      if (Date.now() - t0 > timeout) return null;
      await sleep(step);
    }
  }

  // React-controlled inputs ignore el.value = x; go through the native setter.
  // Clear first: if the DOM already shows the same text (e.g. React state was reset
  // underneath it), React sees "no change" and drops the event.
  function setNative(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const set = Object.getOwnPropertyDescriptor(proto, 'value').set;
    el.focus();
    for (const v of ['', value]) {
      set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function labelOf(el) {
    let lab = el.getAttribute('aria-label') || '';
    const by = el.getAttribute('aria-labelledby');
    if (!lab && by) lab = by.split(' ').map((id) => text(document.getElementById(id))).join(' ');
    if (!lab && el.id) lab = text($(`label[for="${CSS.escape(el.id)}"]`));
    return lab.replace(/\s*\*$/, '').trim();
  }

  // The innermost open dialog that holds form fields, else the page. Other dialogs
  // (receipt viewer, upload progress) don't count.
  function scope() {
    const ds = $$('[role=dialog]').filter(visible).filter((d) => $('[data-nuiexp^="field-"]', d));
    return ds.length ? ds[ds.length - 1] : document;
  }

  function messages() {
    return $$('.sapcnqr-message-dialog, [role=alertdialog]').filter(visible).map(text);
  }

  function fieldEls(root = scope()) {
    return $$('[data-nuiexp^="field-"]', root).filter((el) => !el.getAttribute('data-nuiexp').includes('__'));
  }

  function describe(el) {
    const id = el.getAttribute('data-nuiexp').slice('field-'.length);
    const tag = el.tagName;
    const combo = el.getAttribute('role') === 'combobox' || !!$(nx(`field-${id}__trigger`)) || !!$(nx(`field-${id}__input`));
    const box = el.type === 'checkbox' ? el : (tag !== 'INPUT' && $('input[type=checkbox]', el)) || null;
    const kind = tag === 'TEXTAREA' ? 'textarea' : box ? 'checkbox' : dateIcon(el) ? 'date' : combo ? 'combo' : 'text';
    const required = el.getAttribute('aria-required') === 'true' || el.required === true;
    const readonly = !!(el.readOnly || el.disabled || el.getAttribute('aria-readonly') === 'true' || el.getAttribute('aria-disabled') === 'true');
    let label = labelOf(el);
    let value;
    if (kind === 'checkbox') value = box.checked;
    else if (kind === 'combo') {
      // Some combos are wrapper DIVs whose text is "label \n * \n value".
      const lines = text(el).split('\n').map((l) => l.trim()).filter((l) => l && l !== '*');
      if (!label && lines.length > 1) label = lines.shift();
      value = lines.filter((l) => l !== label).pop() || '';
    } else value = el.value;
    return { id, label, kind, required, readonly, value, placeholder: el.placeholder || undefined };
  }

  async function pickOption(prefix, timeout = 8000) {
    const opt = await waitFor(() => $$('[role=option]').filter(visible).find((o) => text(o).startsWith(prefix)), timeout);
    if (!opt) {
      const seen = $$('[role=option]').filter(visible).map(text).slice(0, 15);
      throw new Error(`no option starting with "${prefix}"; visible options: ${JSON.stringify(seen)}`);
    }
    const chosen = text(opt);
    opt.click();
    await sleep(300);
    return chosen;
  }

  // Date inputs show typed text but don't always commit it (the form then rejects
  // the date on save). Picking the day in the calendar always commits. Day cells
  // carry data-test="YYYY-MM-DD" in every UI language.
  const dateIcon = (el) => el.id && el.id.endsWith('-date-input-field-input')
    ? document.getElementById(el.id.replace(/-input$/, '-icon')) : null;

  async function setDate(el, iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`date must be YYYY-MM-DD, got "${iso}"`);
    dateIcon(el).click();
    const cal = await waitFor(() => $$('[role=dialog]').filter(visible).find((d) => $('[data-calendar-action]', d)), 5000);
    if (!cal) throw new Error('calendar did not open');
    for (let i = 0; i < 60; i++) {
      const cell = $(`button[data-test="${iso}"]`, cal);
      if (cell) {
        cell.click();
        await sleep(400);
        // In a narrow window the calendar is a modal whose pick counts only after "Done".
        const done = visible(cal) && $('button[data-toolbar-region="end"].sapcnqr-button--default', cal);
        if (done) { done.click(); await sleep(400); }
        if (!el.value) throw new Error(`picked ${iso} but the field stayed empty`);
        return el.value;
      }
      const shown = $$('button[data-test^="1"], button[data-test^="2"]', cal).map((b) => b.getAttribute('data-test')).filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t)).sort();
      if (!shown.length) break;
      $(`[data-calendar-action="${iso < shown[0] ? 'previous-view' : 'next-view'}"]`, cal).click();
      await sleep(250);
    }
    throw new Error(`could not reach ${iso} in the calendar`);
  }

  async function setCombo(id, value) {
    const el = $(nx(`field-${id}`));
    const input = $(nx(`field-${id}__input`));
    if (input && input.tagName === 'INPUT') {
      // Searchable list (city, cost centre, ...): type to search, then pick.
      input.click();
      setNative(input, value);
      return pickOption(value);
    }
    ($(nx(`field-${id}__trigger`)) || el).click();
    return pickOption(value);
  }

  const api = {
    // Where are we? Use it first after every navigation.
    state() {
      const p = location.pathname;
      const m = p.match(/\/reports\/([0-9A-F]+)/i);
      let page = 'other';
      if (/signin|login/i.test(p) || $('input[name=username], #username-input')) page = 'signin';
      else if (/\/expenses\/new/.test(p)) page = 'new-expense';
      else if (/\/expenses\//.test(p)) page = 'expense';
      else if (m) page = 'report';
      else if (/\/nui\/expense/.test(p)) page = 'expense-list';
      else if (/\/home/.test(p)) page = 'home';
      return {
        page,
        url: location.href,
        reportId: m ? m[1] : null,
        dialog: scope() === document ? null : text($('h2', scope())) || 'open',
        messages: messages(),
        cookieBanner: !!$('#truste-show-consent'),
      };
    },

    // Pick the sign-in link out of a Concur sign-in email, or out of what the user pasted.
    // mailText: the message as text (HTML works too); concurAddress: the user's Concur
    // address, e.g. https://eu2.concursolutions.com. Unwraps Microsoft Safe Links and
    // accepts only an https otl_verify link on the Concur address's own domain; anything
    // else comes back as { link: null, reason, hosts } so nothing unexpected gets opened.
    // open = true also opens the link in this tab, so it needn't be copied again.
    signInLink(mailText, concurAddress, open = false) {
      const labels = new URL(concurAddress).hostname.toLowerCase().split('.');
      const domain = (labels.length > 2 ? labels.slice(1) : labels).join('.');
      const onDomain = (h) => h === domain || h.endsWith('.' + domain);
      const urls = [];
      for (const raw of String(mailText).match(/https?:\/\/[^\s"'<>()[\]]+/g) || []) {
        let u;
        try { u = new URL(raw.replace(/&amp;/g, '&').replace(/[.,;:]+$/, '')); } catch (e) { continue; }
        const inner = /(^|\.)safelinks\.protection\.outlook\.com$/i.test(u.hostname) && u.searchParams.get('url');
        if (inner) { try { u = new URL(inner); } catch (e) { continue; } }
        urls.push(u);
      }
      const hosts = [...new Set(urls.map((u) => u.hostname.toLowerCase()))];
      const otl = urls.filter((u) => /otl_verify/i.test(u.pathname) && u.search);
      const good = [...new Set(otl.filter((u) => u.protocol === 'https:' && onDomain(u.hostname.toLowerCase())).map((u) => u.href))];
      if (good.length === 1) {
        if (open) setTimeout(() => { location.href = good[0]; }, 100);
        return { link: good[0], domain, opened: !!open };
      }
      const reason = good.length > 1 ? 'several sign-in links'
        : otl.length ? `sign-in link is not on ${domain}` : 'no sign-in link';
      return { link: null, reason, domain, hosts };
    },

    // Fields of the form currently open (report header dialog or expense page).
    readForm() {
      return { fields: fieldEls().map(describe), messages: messages() };
    },

    // Fill fields by id: { name: 'x', location: '杭州', receiptType: '增值税普通发票' }.
    // Text/date fields get the value as-is; combos pick the first option whose text
    // starts with the value. Fills in the given order and reports each result.
    async fill(values) {
      const results = {};
      for (const [id, value] of Object.entries(values)) {
        const el = $(nx(`field-${id}`), scope()) || $(nx(`field-${id}`));
        if (!el) { results[id] = { ok: false, error: 'field not on this form' }; continue; }
        try {
          const d = describe(el);
          if (d.kind === 'combo') results[id] = { ok: true, value: await setCombo(id, String(value)) };
          else if (d.kind === 'date') results[id] = { ok: true, value: await setDate(el, String(value)) };
          else if (d.kind === 'checkbox') {
            const box = el.type === 'checkbox' ? el : $('input[type=checkbox]', el);
            if (box.checked !== !!value) box.click();
            results[id] = { ok: true, value: box.checked };
          }
          else { setNative(el, String(value)); el.blur(); results[id] = { ok: true, value: el.value }; }
        } catch (e) {
          results[id] = { ok: false, error: String(e.message || e) };
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
        await sleep(150);
      }
      return { results, messages: messages() };
    },

    // Open the "create report" dialog (navigates; call state()/readForm() after it loads).
    newReport() {
      location.href = `${location.origin}/nui/expense?modal=header&context=new-report`;
      return { navigating: true };
    },

    // Open a report, or a new expense of a given type in it (expenseTypeId from pickExpenseType).
    openReport(reportId) {
      location.href = `${location.origin}/nui/expense/reports/${reportId}`;
      return { navigating: true };
    },
    newExpense(reportId, expenseTypeId) {
      location.href = `${location.origin}/nui/expense/reports/${reportId}/expenses/new?expenseTypeId=${encodeURIComponent(expenseTypeId)}`;
      return { navigating: true };
    },

    // Expense types offered by this company. Must be on a report page.
    async expenseTypes() {
      if (!$(nx('expense-type-list-container'))) {
        const m = location.pathname.match(/\/reports\/([0-9A-F]+)/i);
        if (!m) throw new Error('open a report first');
        history.pushState({}, '', `${location.pathname}?modal=add-expense&view=create_new_expense`);
        dispatchEvent(new PopStateEvent('popstate'));
      }
      const box = await waitFor(() => $(nx('expense-type-list-container')));
      if (!box) throw new Error('expense type list did not open');
      const groups = {};
      for (const item of $$('[data-nuiexp*="-listItem-"]', box)) {
        const [group, name] = item.getAttribute('data-nuiexp').split('-listItem-');
        (groups[group] = groups[group] || []).push(name);
      }
      return groups;
    },

    // Click an expense type in the open list and return its expenseTypeId.
    // Prefer the category group over the "recently used" group when both exist.
    async pickExpenseType(name) {
      await api.expenseTypes();
      const items = $$(`[data-nuiexp$="-listItem-${name}"]`);
      const item = items.find((i) => /^\d/.test(i.getAttribute('data-nuiexp'))) || items[0];
      if (!item) throw new Error(`expense type "${name}" not found`);
      item.click();
      const url = await waitFor(() => /expenseTypeId=/.test(location.search) && location.href);
      return { expenseTypeId: url ? new URL(url).searchParams.get('expenseTypeId') : null, url };
    },

    // Save the open report-header dialog or expense form; returns where we ended up.
    // A message dialog left open from an earlier attempt is closed first, so the
    // result always reflects this save. Success = the form closed (URL changed)
    // with no message dialog; otherwise `messages` says which field was rejected.
    async save() {
      while (messages().length) await api.closeMessage();
      const btn = $(nx('erh-btn-report-header-submit')) || $(nx('exp-save-expense'));
      if (!btn) throw new Error('no save button on this page');
      const before = location.href;
      btn.click();
      await waitFor(() => location.href !== before || messages().length, 12000);
      await sleep(1500);
      return { ...api.state(), saved: location.href !== before && messages().length === 0 };
    },

    // Close an error/info message dialog.
    async closeMessage() {
      const dlg = $$('.sapcnqr-message-dialog').filter(visible).pop();
      if (!dlg) return 'none';
      const btns = $$('button', dlg);
      (btns.find((b) => /关闭|close/i.test(text(b))) || btns[btns.length - 1]).click();
      await sleep(800);
      return 'closed';
    },

    // Confirm "append this image to the existing receipt" (the primary button).
    async confirmAppend() {
      const dlg = await waitFor(() => $$('.sapcnqr-message-dialog').filter(visible).pop(), 15000);
      if (!dlg) return 'no confirmation shown';
      const btn = $('button.sapcnqr-button--primary, button[class*=primary]', dlg) || $('button', dlg);
      const label = text(btn);
      btn.click();
      await sleep(1000);
      return `clicked ${label}`;
    },

    // Report summary: title, status, total, expenses and policy alerts.
    async report() {
      await waitFor(() => $(nx('report.title')));
      const receiptOf = (row) => {
        const thumb = $('[data-nuiexp^="receipt-thumbnail-button-"]', row);
        return thumb ? thumb.getAttribute('data-nuiexp').slice('receipt-thumbnail-button-'.length) : null;
      };
      // A wide window shows a table; a narrow one shows a list of cards that
      // holds only type, date and amount.
      const table = $(nx('report-entries-table'));
      const list = !table && $(nx('report-entries-list'));
      const rows = list
        ? $$('[role=listitem]', list).map((li) => {
          const lines = text($(nx('list-main-cell'), li)).split('\n').map((l) => l.trim()).filter(Boolean);
          return {
            date: lines.find((l) => /^\d{4}-\d{2}-\d{2}$/.test(l)) || '',
            type: lines[0] || '',
            vendor: null,
            location: null,
            payment: null,
            amount: text($(nx('approved-amount'), li)),
            receipt: receiptOf(li),
            hasAlert: !!$(nx('badge-warning-icon'), li),
          };
        })
        : $$('[role=row]', table || document).filter((tr) => $(nx('date-cell'), tr)).map((tr) => {
          const cell = (n) => text($(nx(n), tr));
          return {
            date: cell('date-cell'),
            type: cell('expense-type-cell'),
            vendor: cell('vendor-name'),
            location: cell('location-name'),
            payment: cell('payment-type-cell'),
            amount: cell('approved-amount'),
            receipt: receiptOf(tr),
            hasAlert: !!$(nx('badge-warning-icon'), tr),
          };
        });
      // Alerts come grouped: the report itself, then one group per expense
      // ("费用 / 出租车 / CNY 112.60"), each a heading followed by a list.
      let alerts = [];
      const alertBtn = $(nx('report-exceptions-popover-button'));
      if (alertBtn) {
        const before = new Set($$('[role=dialog]').filter(visible));
        alertBtn.click();
        const pop = await waitFor(() => $$('[role=dialog]').filter(visible).find((d) => !before.has(d)), 4000);
        if (pop) {
          // Keep message text, drop the "view" link (one short word in any language).
          const msg = (el) => text(el).split('\n').map((l) => l.trim()).filter((l) => l.length > 4).join(' ');
          const box = $('.sapcnqr-messagelist__container', pop);
          if (box) {
            let group = null;
            for (const el of box.children) {
              if (el.matches('.sapcnqr-list__heading')) {
                group = { for: $$('span', el).map(text).filter(Boolean).join(' - '), messages: [] };
                alerts.push(group);
              } else if (group) {
                group.messages.push(...$$('.sapcnqr-messageinline', el).map(msg).filter(Boolean));
              }
            }
          } else {
            alerts = [{ for: null, messages: text(pop).split('\n').map((l) => l.trim()).filter((l) => l.length > 4) }];
          }
        }
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        if (alertBtn.getAttribute('aria-expanded') === 'true') alertBtn.click();
      }
      return {
        reportId: (location.pathname.match(/\/reports\/([0-9A-F]+)/i) || [])[1] || null,
        title: text($(nx('report.title'))).split('\n')[0],
        status: text($(nx('report-status'))),
        // The list footer reads "<label>:\nCNY 35.00"; keep the amount line, as the table shows it.
        total: text($(nx('report-entries-table-footer')) || $(nx('report-entries-list-footer'))).split('\n').pop().trim(),
        expenses: rows,
        alerts,
      };
    },

    // Open the receipt viewer of one expense row (by uploaded file name); the
    // viewer then offers [data-nuiexp="erc-inp-upload-file"] to append pages.
    async openReceipt(fileName) {
      const btn = $(nx(`receipt-thumbnail-button-${fileName}`));
      if (!btn) throw new Error(`no receipt "${fileName}" on this report`);
      btn.click();
      const ok = await waitFor(() => $(nx('receipt-viewer__append')), 15000);
      return { open: !!ok };
    },
    async closeReceipt() {
      const b = $(nx('erc-btn-close'));
      if (!b) return 'no receipt viewer open';
      b.click();
      await sleep(800);
      return 'closed';
    },

    // Compare the report with the claim plan: [{date:'2026-11-26', amount:41.5}, ...].
    // Matches rows by date + amount, so the check doesn't depend on wording.
    async check(plan) {
      const r = await api.report();
      const num = (s) => Number(String(s).replace(/[^\d.-]/g, ''));
      const left = r.expenses.map((e) => ({ ...e, n: num(e.amount) }));
      const missing = [];
      for (const p of plan) {
        const i = left.findIndex((e) => e.date === p.date && Math.abs(e.n - Number(p.amount)) < 0.005);
        if (i < 0) missing.push(p); else left.splice(i, 1);
      }
      const planTotal = plan.reduce((s, p) => s + Number(p.amount), 0);
      return {
        ok: !missing.length && !left.length && r.expenses.every((e) => e.receipt) && Math.abs(num(r.total) - planTotal) < 0.005,
        total: r.total,
        planTotal: Math.round(planTotal * 100) / 100,
        missingInReport: missing,
        notInPlan: left.map(({ n, ...e }) => e),
        withoutReceipt: r.expenses.filter((e) => !e.receipt).map((e) => `${e.date} ${e.type} ${e.amount}`),
        alerts: r.alerts,
      };
    },

    // Submit, in two calls so the user's certification stays theirs:
    // submit() clicks Submit and continues through the informational pages
    // (summary, receipt reminders), then stops at the employee agreement — or at
    // any page it doesn't know — and returns that page's text and buttons.
    // acceptAndSubmit() accepts the agreement; call it only after the user has
    // read the agreement and said yes.
    async submit() {
      const dialogs = () => $$('[role=dialog], [role=alertdialog], .sapcnqr-message-dialog').filter(visible);
      const btn = $(nx('reportActionButtons.submitButton'));
      if (!btn) throw new Error('no Submit button: open the report first');
      btn.click();
      const seen = [];
      const known = ['erp-btn-summary-footer-submit', 'erc-btn-continue'];
      for (let i = 0; i < 6; i++) {
        // Pages load their content after opening (the summary says "loading totals"),
        // so wait until one shows a button we know before reading it.
        const ready = (d) => $(nx('accept-and-create-button'), d) || known.some((n) => $(nx(n), d));
        const dlg = (await waitFor(() => dialogs().filter(ready).pop(), 20000)) || dialogs().pop();
        if (!dlg) return { stopped: 'no dialog', seen, ...api.state() };
        await sleep(500);
        const page = text(dlg).split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
        const buttons = $$('button', dlg).map((b) => b.getAttribute('data-nuiexp')).filter((n) => n && n !== 'view-link');
        if ($(nx('accept-and-create-button'), dlg)) return { stopped: 'agreement', agreement: page, seen };
        const next = known.map((n) => $(nx(n), dlg)).find(Boolean);
        if (!next) return { stopped: 'unknown page', page, buttons, seen };
        seen.push(page.slice(0, 300));
        next.click();
        await waitFor(() => !next.isConnected || !visible(next), 10000);
      }
      return { stopped: 'too many pages', seen };
    },
    async acceptAndSubmit() {
      const b = $(nx('accept-and-create-button'));
      if (!b) throw new Error('no agreement open: call submit() first');
      const before = text($(nx('report-status')));
      b.click();
      // The status re-renders a moment after the dialog closes.
      await waitFor(() => { const s = text($(nx('report-status'))); return s && s !== before; }, 20000);
      return { statusBefore: before, status: text($(nx('report-status'))), ...api.state() };
    },

    // Receipts uploaded but not attached to any expense ("可用发票" / available
    // receipts). Shown on the expense home (/nui/expense) and on a report's
    // availableReceipts page. Abandoned uploads and receipts of a deleted report end up here.
    unattachedReceipts() {
      return $$(nx('receipts.receiptTile')).filter(visible).map((t) => {
        const [name, ...rest] = text(t).split('\n');
        return { name: name.trim(), info: rest.join(' ').trim() };
      });
    },
    // Delete one of them by file name (only files you uploaded in this run).
    async deleteReceipt(fileName) {
      const tile = $$(nx('receipts.receiptTile')).filter(visible).find((t) => text(t).split('\n')[0].trim() === fileName);
      if (!tile) throw new Error(`no unattached receipt "${fileName}"`);
      const del = $(nx('delete-receipt-button'), tile);
      if (!del) throw new Error('no delete button on the receipt tile');
      del.click();
      // The confirmation's buttons are erc-btn-delete-<n> / erc-btn-do-not-delete-<n>.
      const yes = await waitFor(() => $$('[data-nuiexp^="erc-btn-delete"]').filter(visible).pop(), 5000);
      if (!yes) throw new Error('no delete confirmation shown');
      yes.click();
      await waitFor(() => !tile.isConnected, 15000);
      return { deleted: fileName, left: api.unattachedReceipts().map((r) => r.name) };
    },

    // Fallback for browser tools that cannot set files on an <input type=file>:
    // put a base64 file on the input. selector: e.g. '[data-nuiexp="upload-receipt"]'.
    async attachBase64(selector, fileName, base64, mime = 'application/pdf') {
      const input = $(selector);
      if (!input) throw new Error(`no file input ${selector}`);
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const dt = new DataTransfer();
      dt.items.add(new File([bytes], fileName, { type: mime }));
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return { attached: fileName, size: bytes.length };
    },
  };

  window.concur = api;
})();
