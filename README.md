<div align="center">

<img src="skills/concur-autopilot/assets/icon.svg" width="96" alt="">

# Concur Autopilot

**Tell your AI what you spent and where the receipts are. It fills in your SAP Concur expense report.**

**English** · [中文](README.zh-CN.md)

![version](https://img.shields.io/badge/version-0.2.5-0070F2?style=flat-square&labelColor=131E29)
![agents](https://img.shields.io/badge/agents-Claude_Code_%C2%B7_Codex_%C2%B7_Qoder_%C2%B7_any_skill_loader-0070F2?style=flat-square&labelColor=131E29)
![platform](https://img.shields.io/badge/platform-Windows_%C2%B7_macOS-0070F2?style=flat-square&labelColor=131E29)
![install](https://img.shields.io/badge/install-nothing_needed-0070F2?style=flat-square&labelColor=131E29)

</div>

Say "Claim last week's taxi and train tickets, the invoices are in my inbox." Your AI then:

- **finds the receipts** in your mailbox, in files you hand it, or in a folder, and keeps only those dated within the trip;
- **fills in the report**: signs in to Concur, creates the report, enters each expense, uploads invoices and itineraries;
- **checks, then stops**: compares totals, reads the policy alerts, shows you the summary, and submits only when you say so.

## Why it's safe to use

- **It doesn't submit for you.** It stops before submitting and shows you the certification you'd be signing.
- **It never handles your password.** You type passwords and codes yourself; a one-time sign-in link from your mailbox is opened only after its domain is checked.
- **It only changes what it created.** Your existing reports, drafts and receipts are left alone.
- **It runs on your computer.** It drives Concur in a browser on your machine; there is no server in between.

## Install

Any AI agent that loads skills works: Claude Code, Codex, Qoder, and the 70+ agents the [skills CLI](https://github.com/vercel-labs/skills) supports. Pick one way.

**Ask your AI** (works in any agent). Send it this:

```text
Install the concur-autopilot skill for me: download the skills/concur-autopilot folder from https://github.com/seacen/concur-autopilot and put it in your user-level skills folder (not in this project), so it's available in every conversation. Then tell me where you put it.
```

**skills CLI**:

```bash
npx skills add seacen/concur-autopilot -g
```

**Plugin marketplaces**:

| Agent | Commands |
|---|---|
| Claude Code | `/plugin marketplace add seacen/concur-autopilot`, then `/plugin install concur-autopilot@concur-autopilot` |
| Codex | `codex plugin marketplace add seacen/concur-autopilot`, then `codex plugin add concur-autopilot@concur-autopilot` |
| Qoder CLI | `qodercli plugins marketplace add seacen/concur-autopilot`, then `qodercli plugins install concur-autopilot` (Qoder CN: use `qoderclicn` instead of `qodercli`) |

**Desktop apps, no terminal**: download the zip from [Releases](https://github.com/seacen/concur-autopilot/releases). Apps that import plugins take it as is (in Qoder: Extensions → Plugins → Add Plugins → Import plugin); otherwise put the zip's `skills/concur-autopilot` folder into the app's skills folder.

Start a new conversation afterwards; agents load skills when a conversation starts.

## First run

It asks three things: the email you sign in to Concur with, your company's Concur address, and your company. The answers stay on your computer in `~/.concur-autopilot/me.md` (Windows: `$env:USERPROFILE\.concur-autopilot\me.md`), so it won't ask again.

## Your company's Concur profile

Every company configures Concur differently: expense types, required fields, characters it rejects, policy alerts. After the first run it writes what it learned to `~/.concur-autopilot/companies/<company>.md` and follows it next time. Colleagues can share this file; drop it into the same folder. Plugin updates don't touch that folder.

## Limits today

- Corporate card transactions aren't automated yet; it handles those with you.
- Tested on SAP Concur's NextGen expense UI only.

SAP Concur is a trademark of SAP SE. This project isn't affiliated with SAP. You remain responsible for the accuracy of what you claim.
