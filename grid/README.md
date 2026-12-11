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
| `tools/build_taboos.py` | Builds `taboos.js` and the backend's `grid/taboos.csv` from the Phase 1 export |
| `config.js` | Backend URL (the same as the Taboo form's), contact email, form version, round size |
| `data.js` | Countries, ethnic-group and language suggestions, religions (copied from `../taboo/data.js`) |
| `i18n.js` | Interface text in English and French |
| `i18n-ar.js` | Interface text in Arabic (the page switches to right-to-left) |
| `styles.css` | Taboo form styles plus the grid styles at the end |

The backend lives with the Taboo form: `../taboo/backend/Code.gs` (the relay, which handles both forms) and `../taboo/backend/data-repo/` (including `scripts/build_grid_exports.py`).

## The taboo list

`taboos.js` holds every taboo from the Phase 1 export (only rows whose `Pick` column starts with "Y": 93 today). It is generated, so don't edit it by hand. Put the Phase 1 export (`taboo_id, text, text_language, translation_en, …`) in this folder and run:

```bash
python grid/tools/build_taboos.py "grid/taboos - taboos.csv.csv"
```

This writes two files, both with **taboo-level fields only**. It never copies `user_id`, `submission_id` or any `p_*` participant column:

- `grid/taboos.js`: what the page shows. Each item's `id` is its Phase 1 `taboo_id`, so Phase 2 answers join straight back to Phase 1. `en` is the English text, or `translation_en` for taboos given in another language. Every taboo has one `text`, shown whatever the interface language: the original for taboos given in French or Arabic, English for all others.
- `../taboo/backend/data-repo/grid/taboos.csv`: the same list with the Phase 1 metadata (theme, scope, belongs_to, strength, source). Copy it to `grid/taboos.csv` in `AfriTabooBench`. The exports use it to attach the text and metadata to every summary row, and to list taboos nobody has answered yet.

`SET_VERSION` is a hash of the list, so it changes by itself when the list does. The raw export holds participants' ethnicity and religion: `.gitignore` keeps `grid/*.csv` out of this public repo. Never commit it.

To drop a taboo once people have answered it, add `retired: true` to it rather than deleting it, so old answers stay interpretable.

## How the grid works

- **Rounds.** Each round shows up to `BATCH_SIZE` taboos (15 per set, set in `config.js`; `0` shows every taboo at once). After each set, people choose "Keep going" or "Finish here". On phones the set shows one taboo at a time, and tapping an answer moves to the next. After submitting, people can do another round with taboos they haven't seen. Each taboo is shown to a participant only once.
- **Random order per person.** Each participant gets their own shuffled order, kept on their device, so position effects average out and the taboos are covered evenly. When you add taboos later, they're added to the end of each person's queue in random order.
- **Every item needs an answer** on the five-point scale; there is no "Not sure" option.
- **Old answers.** Answers saved on a device under the old yes / no scale are dropped when the round loads.
- **Linked to the Taboo form.** If someone already did the Taboo form on the same device, Grid picks up their participant ID and profile (they still give consent again) and tells them so. `?uid=AT-XXXX-XX` pre-fills an ID.
- **Same offline safety as the Taboo form:** autosave, an outbox that retries failed submissions, submission IDs so retries never duplicate, and a honeypot field against bots.

Recruitment links work the same way: `?ref=CODE` tags submissions and `?lang=fr` / `?lang=ar` picks the language.

## Setup (about 5 minutes: no new repo, token, or deployment)

`config.js` already points at the Taboo form's relay. That relay only accepts Grid answers once it is running the updated code:

1. **Update the relay.** Open the existing AfriTaboo project at [script.google.com](https://script.google.com) and replace its code with the current `../taboo/backend/Code.gs`. Then **Deploy → Manage deployments → Edit → Version: New version → Deploy**. This keeps the same `/exec` URL, so the Taboo form carries on working. Its Script properties (token, repo) stay as they are.
2. **Update the data repo.** Copy `../taboo/backend/data-repo/scripts/build_grid_exports.py`, `../taboo/backend/data-repo/grid/taboos.csv` (to `grid/taboos.csv`) and the updated `../taboo/backend/data-repo/.github/workflows/build-exports.yml` into `AfriTabooBench`, and push. Pushing `grid/taboos.csv` rebuilds the exports.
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
- [ ] Add French and Arabic translations for the taboos. Most only have English for now, so French and Arabic speakers see the English text.
- [ ] Update the relay and the data repo (above), and send a test round.
- [ ] Add `CONTACT_EMAIL` in `config.js`.
- [ ] Have native speakers review the French (`i18n.js`) and Arabic (`i18n-ar.js`) text.
- [ ] Pilot with a few people, then bump `FORM_VERSION` if you change any questions.
