# AfriTaboo Grid: "Is this a taboo in your culture?"

Live at `https://salimoyinlola.com/grid/` once pushed. It's a static page with no build step, set up the same way as the Taboo form in `../taboo/`. This is Phase 2. People describe their culture once, then go through the taboos collected in Phase 1 and say how their culture sees each one:

| Answer | Stored as | Score |
|---|---|---:|
| Strongly forbidden | `strongly_forbidden` | −2 |
| Frowned upon | `frowned_upon` | −1 |
| No expectation (neutral) | `neutral` | 0 |
| Encouraged | `encouraged` | +1 |
| Expected | `expected` | +2 |

There is no "Not sure" option: every item needs one of the five answers, and people are asked to go with their best guess. (The relay and exports still accept `unsure`, so any older answers are kept, off the scale.)

Answers go to the **same private repository as the Taboo form** ([`salimcodes/AfriTabooBench`](https://github.com/salimcodes/AfriTabooBench)) through the **same Apps Script relay** (`../taboo/backend/Code.gs`). They are kept in their own `grid/` folder there:

```
participant's browser ──POST──▶ Apps Script relay (shared with /taboo/) ──commit──▶ AfriTabooBench/grid/submissions/
                                                                                     └─ GitHub Action rebuilds grid/exports/*.csv
```

Nothing is stored in this website repo. It is public, and participants' ethnicity and religion must not end up here.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page: welcome and consent → your culture → the grid → thank-you |
| `app.js` | Logic: profile, grid, rounds, autosave, submission queue |
| `taboos.js` | **The taboos to show.** Generated from the Phase 1 export, see "The taboo list" below |
| `tools/build_taboos.py` | Builds `taboos.js`, the backend's `grid/items.csv` and `grid/taboos.csv`, and the review in `review/` |
| `tools/grid_items.csv` | The editorial decisions: wording, merges, splits, removals, attention checks |
| `config.js` | Backend URL (the same as the Taboo form's), contact email, form version, round size |
| `data.js` | Countries, ethnic-group and language suggestions, religions (copied from `../taboo/data.js`) |
| `i18n.js` | Interface text in English and French |
| `i18n-ar.js` | Interface text in Arabic (the page switches to right-to-left) |
| `styles.css` | Taboo form styles plus the grid styles at the end |

The backend lives with the Taboo form: `../taboo/backend/Code.gs` (the relay, which handles both forms) and `../taboo/backend/data-repo/` (including `scripts/build_grid_exports.py`).

## The taboo list

`taboos.js` holds the grid items: the Phase 1 taboos whose `Pick` is "Y" or "Y (NC)" (93), reworded and cleaned up into 88 items. It is generated, so don't edit it by hand. The decisions live in `tools/grid_items.csv`, one row per item:

- **Actions, one at a time, in English:** "Eating eggs", "Sweeping at night". A taboo that names two acts is split in two (`<taboo_id>-1`, `-2`). Taboos given in another language use their English translation. Each item also has French and Arabic wording (`grid_text_fr`, `grid_text_ar` in `tools/grid_items.csv`), shown when the page is in that language; every answer records the language and exact wording shown (`shown_lang`, `shown_text`).
- **Similar taboos are merged** into one item, listing every Phase 1 taboo behind it in `source_taboo_ids`.
- **Removed:** taboos whose act is a crime, violence or a violation of human rights (`action = remove`, with the reason).
- **Attention checks:** items with `attention_check = 1` are shown twice in one set (see Rounds).

Put the Phase 1 export in this folder (it is gitignored) and run:

```bash
python grid/tools/build_taboos.py "grid/taboos - taboos.csv.csv"
```

This writes two files, both with **taboo-level fields only**. It never copies `user_id`, `submission_id` or any `p_*` participant column:

- `grid/taboos.js`: what the page shows, with the list of attention checks.
- `grid/review/REVIEW.md` and `ANALYSIS.md` (gitignored, since they use contributors' country and religion): what was merged, split, removed and flagged, and the grid by source country, culture, religion and theme.
- `../taboo/backend/data-repo/grid/items.csv` (one row per grid item) and `grid/taboos.csv` (one row per Phase 1 taboo, with what happened to it). Copy both to `grid/` in `AfriTabooBench`. The exports join answers to `items.csv` by `item_id`.

`SET_VERSION` is a hash of the list, so it changes by itself when the list does. The raw export holds participants' ethnicity and religion: `.gitignore` keeps `grid/*.csv` out of this public repo. Never commit it.

To drop a taboo once people have answered it, add `retired: true` to it rather than deleting it, so old answers stay interpretable.

## How the grid works

- **Sets.** The 88 taboos are split into 2 fixed sets (50, then 38), pinned in the `set` column of `tools/grid_items.csv`. On 2026-12-12, halfway through collection, the sets were re-sampled because most people stop after set 1: the new set 1 is the 38 taboos of the old set 2 plus 12 drawn at random (seed 20261212) from the old set 1, and the new set 2 is the other 38 of the old set 1. Answers carry `set_version` (`p1-838c4d0e` before, `p1-e2d46ad8` after). With the `set` column empty, the build deals the items out by main category instead (`SET_SIZES`). The sets are in `taboos.js` and are the same for everyone: everyone does set 1, then set 2, and after a set everyone has seen the same taboos. Only the order inside a set is shuffled, separately for each person. Each set also plants its attention check twice, once in the first third and again in the last third, so the sets show 51 and 39 cards. The repeat is sent as `<item_id>#repeat`, and the data repo writes `grid/exports/attention_checks.csv` comparing the two answers after every submission. After each set, people choose "Keep going" or "Finish here". On phones the set shows one taboo at a time, and tapping an answer moves to the next. No numbers or counts are shown. Above the taboos, an answer key shows the five answers in order (a red-to-green bar from "more forbidden" to "more expected") with what each one means. Each answer button has the same colour strip, and hovering over a button (or tabbing to it) shows its meaning. `grid/review/REVIEW.md` lists the taboos in each set.
- **Random order per person.** Each participant gets their own shuffled order, kept on their device, so position effects average out and the taboos are covered evenly. When you add taboos later, they're added to the end of each person's queue in random order.
- **Every item needs an answer** on the five-point scale; there is no "Not sure" option.
- **Old answers.** Answers saved on a device under the old yes / no scale are dropped when the round loads.
- **Linked to the Taboo form.** If someone already did the Taboo form on the same device, Grid picks up their participant ID and profile (they still give consent again) and tells them so. `?uid=AT-XXXX-XX` pre-fills an ID.
- **Same offline safety as the Taboo form:** autosave, an outbox that retries failed submissions, submission IDs so retries never duplicate, and a honeypot field against bots.

Recruitment links work the same way: `?ref=CODE` tags submissions and `?lang=fr` / `?lang=ar` picks the language.

## Setup (about 5 minutes: no new repo, token, or deployment)

`config.js` already points at the Taboo form's relay. That relay only accepts Grid answers once it is running the updated code:

1. **Update the relay.** Open the existing AfriTaboo project at [script.google.com](https://script.google.com) and replace its code with the current `../taboo/backend/Code.gs`. Then **Deploy → Manage deployments → Edit → Version: New version → Deploy**. This keeps the same `/exec` URL, so the Taboo form carries on working. Its Script properties (token, repo) stay as they are.
2. **Update the data repo.** Copy `../taboo/backend/data-repo/scripts/build_grid_exports.py`, `../taboo/backend/data-repo/grid/items.csv` and `grid/taboos.csv` (to `grid/`) and the updated `../taboo/backend/data-repo/.github/workflows/build-exports.yml` into `AfriTabooBench`, and push. Pushing them rebuilds the exports.
3. **Test.** Push this site, submit one round on `/grid/`, and check that `grid/submissions/AT-…/….json` appears in `AfriTabooBench`, then `grid/exports/` about a minute later. Delete the test folder afterwards.

Until step 1 is done, Grid submissions are refused and stay queued on the participant's device, which retries them later. To try the page without sending anything, set `ENDPOINT: ""` (local test mode: answers stay in the browser and can be downloaded as JSON).

## What lands in the data repo

```
grid/submissions/<participant-id>/<submission-id>.json   one file per round, never overwritten
grid/exports/responses.csv         one row per answer, participant attributes attached (is_latest marks the answer that counts)
grid/exports/taboo_summary.csv     per taboo in the grid: text and Phase 1 metadata, count per answer, mean score (−2…+2),
                                   spread (sd), share forbidden or frowned upon, most common answer, number of countries
grid/exports/taboo_by_country.csv  the same counts and scores, split by country
grid/exports/participants.csv      one row per participant
grid/exports/submissions.csv       audit log and feedback
grid/exports/SUMMARY.md            headline counts and the least-answered taboos
```

Participant IDs are shared with the Taboo form, so `grid/exports/*.csv` joins to `exports/*.csv` on `user_id`. To withdraw someone, delete `grid/submissions/<their ID>/` as well as `submissions/<their ID>/`.

## What each submission contains

**Participant:** the same culture questions as the Taboo form: country, time lived there, ethnic group(s), languages (first language first), religion(s), and optionally region, age band, urban or rural upbringing, and gender.

**Each answer:** `taboo_id`, `answer` (one of the six values above), `scale_value` (−2…+2, empty for "not sure"), the language and exact text that was shown, its position in the round, seconds taken, and how many times the person changed their answer.

**Metadata:** round number, round size, taboo set version, form version, UI language, recruiter code, device type, and whether the ID came from the Taboo form.

## Before launch

- [x] Add the taboos to `taboos.js` (generated from the Phase 1 export).
- [x] French and Arabic speakers see the taboos translated (from `grid_text_fr` / `grid_text_ar`). Have a native speaker check the wording.
- [ ] Update the relay and the data repo (above), and send a test round.
- [ ] Add `CONTACT_EMAIL` in `config.js`.
- [ ] Have native speakers review the French (`i18n.js`) and Arabic (`i18n-ar.js`) text.
- [ ] Pilot with a few people, then bump `FORM_VERSION` if you change any questions.
