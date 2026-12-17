# Validation

Two rounds of expert walkthrough found 17 issues. Every high and medium one is fixed in the build; three low ones remain. Interviews and a usability test with real payments ops people haven't been run yet.

## Method

A cognitive walkthrough run with Claude. Five personas — Mara (ops lead), Jonas (payments ops), Priya (finance), Sofia (support) and Ben (engineering) — each worked through their scenarios in the live build at 1440 × 900, plus the usability task "Find out why UK cards dropped and fix it" as Mara. Each step was judged against what that persona needs to know and trust.

Severity: **high** means a persona trusts something that isn't true, or can move money or routing without the check they rely on. **Medium** slows or confuses them without misleading them. **Low** is polish.

## Rounds

| Round | Date | Build | Found | Outcome |
|---|---|---|---|---|
| Walkthrough 1 | 14 Dec 2026 | `d977e8c` | 12: 4 high, 5 medium, 3 low | 4 high and 2 medium fixed, 3 medium partly fixed (`c2c33d6`, `c08ae83`) |
| Walkthrough 2 | 16 Dec 2026 | `c08ae83` | 5 new: 2 medium, 3 low | All 5 fixed, plus the rest of the partly fixed ones (`a1a1afa`, `b220190`) |
| Interviews and usability test | Not run yet | | | |

## Issues

| # | Issue | Severity | Status | Fix |
|---|---|---|---|---|
| 1 | Review's replay can't catch a bad order | High | Fixed | The board marks rules that can never match; Review lists each change's effect and the send button counts unreachable rules |
| 2 | An approved temporary change leaves no trace | High | Fixed | Rule, board and Overview show "Temporary · until 12:02", time left, End now and Extend |
| 3 | Overview releases €18,500 in one click | High | Fixed | The card only opens the request in Approvals |
| 4 | Incident alert hidden at 1440 px | High | Fixed | The incident leads the Needs attention card at every width |
| 5 | One rule has three numbers | Medium | Fixed | One number from the board position, always with the name; new rules show New |
| 6 | Approvals go to the wrong roles, with wrong expiry text | Medium | Fixed | Routed by role, read-only "Waiting on others", expiry per request type |
| 7 | No client-safe wording for support | Medium | Fixed | "What to tell the client" with Copy on failed payments; ⌘K finds clients |
| 8 | Payout-cover maths doesn't add up | Medium | Fixed | New transfer counts the pending request and pre-fills the 3-day amount |
| 9 | Connect is one click | Medium | Fixed | Credentials, a €1 test and webhooks, then a 5% trial on traffic the provider handles |
| 10 | Headline understates the incident | Low | Open | |
| 11 | Payment IDs repeat | Low | Open | |
| 12 | Stale IDs in the scenarios doc | Low | Open | |
| A | A draft renumbers live rules | Medium | Fixed | Numbers count live rules only |
| B | Connect drafts any provider onto UK cards | Medium | Fixed | Trial placed by what the provider supports |
| C | End now declares a false recovery | Low | Fixed | Ending early returns to the incident state |
| D | Incident card drops the recovery count | Low | Fixed | "Cascade recovered 188 of 212" under the title |
| E | "Declined on every provider" after one attempt | Low | Fixed | Names the provider that declined |

The fixes from 17 December haven't been walked through again yet.

## Limits

The personas come from role research and marked assumptions, not interviews. The prototype is signed in as Mara only, so the other four were judged from her view. A walkthrough finds where the design breaks its own promises; it can't show whether real ops people would notice, understand or trust it.

## Next

- Five interviews and five usability sessions, as planned in the case study's Validation tab.
- For the usability task, open the prototype with `?session=test`: it starts with no pending request, so participants make the routing change themselves.
