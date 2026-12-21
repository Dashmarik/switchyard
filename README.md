# Switchyard

[![Pages](https://github.com/Dashmarik/switchyard/actions/workflows/pages.yml/badge.svg)](https://github.com/Dashmarik/switchyard/actions/workflows/pages.yml) [![Screens](https://github.com/Dashmarik/switchyard/actions/workflows/screens.yml/badge.svg)](https://github.com/Dashmarik/switchyard/actions/workflows/screens.yml)

**A payments orchestration console for Dovizia, a fictional online broker.**
Self-initiated design concept by Daria — product design, design system and a working prototype, built end to end with Figma, Claude and GitHub.

**Live prototype:** https://dashmarik.github.io/switchyard/

> Switchyard and Dovizia are invented. The domain is not: routing rules, soft and hard decline codes, cascades with fresh idempotency keys, 3-D Secure, settlement cut-offs and two-person approval for withdrawals all work the way a real payments team would expect. All data is sample data.

---

## The problem

When a payment provider dips, a broker loses deposits for minutes before anyone notices. Payments ops jumps between five provider dashboards to find out why, and risky changes (a new payout account, a rule edit) need a second person without slowing everything else down.

Switchyard is one console that **routes** each payment, **explains** what happened to it, and **asks for a person only when it matters**.

## What's in the prototype

| Area | What it shows |
|---|---|
| Overview | Live approval rate by provider, "Needs attention" queue, routes, a live payments feed (notable by default) |
| Payments | Filterable, sortable table with resizable columns, payment detail with the route taken, attempt timeline and raw log |
| Routing | Ordered rule tiles (first match wins), provider drag-in, rule panel, guided new-rule flow |
| Approvals | Request list joined to a reading pane, two-person approval, "Why is this here?" with the rules that matched |
| Providers, Checkout, Invoices | Provider health and balances, cashier methods and order with a client preview, invoices with a payable drawer |
| Settings | Workspace, routing defaults, editable approval rules (changes need an Admin), notifications |
| States | Loading, empty, error, 404, sign-in and 2-step verification, light and dark |

## How it was built

```
Figma  ──────────►  Claude  ──────────►  GitHub
design system       builds the           history, review,
and screens         prototype, tests     live preview,
   ▲                it with screenshots  screenshot checks
   └──────────── screens and shots updated from the build ◄─┘
```

- **Daria** framed the problem, made the product and design decisions, reviewed every iteration and decided what shipped.
- **Claude** (Anthropic) implemented the prototype under that direction, checked its own work with automated screenshots, and kept the Figma library and screens in step with the code.
- **GitHub** holds the code, the versions and the checks; GitHub Pages serves the live prototype.

The design moved through six versions; the earlier single-file builds are kept in [`versions/`](versions) so the evolution can be compared. v6 brings the pixel language of the Needs attention card into the data: square meters in widgets and provider cards, a Pixels view of the approval chart, and square hour strips in Routes. It also reworks two pages: Providers → Costs and fees now shows what each provider really costs (all-in cost per payment, the same method side by side with the best value per approved payment, costs outside the rates, and the rules that use each fee), and Checkout → Appearance starts from the platform style, with Custom as a switch and a Deposit / Withdraw preview of the same cashier as Methods.

## Validation

Two rounds of expert walkthrough with five personas found 17 issues; every high and medium one is fixed. Interviews and a usability test come next. Findings, severity and fixes: [`docs/validation.md`](docs/validation.md).

For usability sessions, open the prototype with [`?session=test`](https://dashmarik.github.io/switchyard/?session=test): it starts with no pending request, so participants make the routing change themselves.

## Design tokens: one source for code and Figma

`tokens/tokens.py` is the single source of truth. It writes:

- `tokens/tokens.json` — W3C design-token format (primitives, light and dark theme, type, radius, shadow, spacing)
- `src/theme.css` — the Tailwind v4 `@theme` block and dark overrides
- `tokens/contrast.md` — every checked colour pair with its WCAG 2.2 AA ratio

**The build stops if any pair fails contrast.** Current result: 43 of 43 pairs pass, in light and dark.

Figma variables use the same names, so a value can be traced from a Figma layer to a CSS variable:

| Figma variable | CSS variable | Tailwind |
|---|---|---|
| `surface/panel` | `--color-surface-panel` | `bg-surface-panel` |
| `fg/muted` | `--color-fg-muted` | `text-fg-muted` |
| `line/default` | `--color-line` | `border-line` |
| `primary/default` | `--color-primary` | `bg-primary` |
| `danger/subtle` | `--color-danger-subtle` | `bg-danger-subtle` |

Text styles match too: `caption` is 12 / 16 in both (`--text-caption`), and `caption/tight` (12 / 12) is used only for single-line text inside pills.

## Run it

```bash
npm ci                         # Tailwind, Lucide icons, IBM Plex
python build.py                # tokens → contrast check → Tailwind → out/switchyard-v6.html
cp -r logos out/               # provider logos sit next to the HTML
open out/switchyard-v6.html
```

Screenshots of every page and state, light and dark:

```bash
pip install playwright && playwright install chromium
python scripts/screens.py      # → screens/light, screens/dark; fails on any script error
```

## Checks

- **Pages** — every push to `main` builds the prototype and publishes it to GitHub Pages.
- **Screens** — every pull request builds, screenshots 18 pages in light and dark, and attaches them to the run so changes can be reviewed visually.

## Structure

```
src/        app shell, components (kit.js), pages, data, styles
tokens/     token source, generated JSON and contrast report
logos/      provider and method marks (see logos/README.md)
scripts/    Playwright screenshot tooling
docs/       validation findings
versions/   earlier single-file builds (v3, v4, v5)
```

## Credits

Provider and payment-method logos are trademarks of their owners and are used only to illustrate the concept. Icons: [Lucide](https://lucide.dev). Type: IBM Plex.
