# AfriTaboo Grid: "Is this a taboo in your culture?"

Live at `https://salimoyinlola.com/grid/` once pushed. It's a static page with no build step, set up the same way as the Taboo form in `../taboo/`. People describe their culture once, then go through a list of taboos and answer **Yes / No / Not sure** for each one.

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
| `taboos.js` | **The taboos to show.** Empty for now; see "Adding taboos" below |
| `config.js` | Backend URL (the same as the Taboo form's), contact email, form version, round size |
| `data.js` | Countries, ethnic-group and language suggestions, religions (copied from `../taboo/data.js`) |
| `i18n.js` | Interface text in English and French |
| `i18n-ar.js` | Interface text in Arabic (the page switches to right-to-left) |
| `styles.css` | Taboo form styles plus the grid styles at the end |

The backend lives with the Taboo form: `../taboo/backend/Code.gs` (the relay, which handles both forms) and `../taboo/backend/data-repo/` (including `scripts/build_grid_exports.py`).

## Adding taboos

Put them in `taboos.js`:

```js
window.AFRITABOO_GRID_TABOOS = {
  SET_VERSION: "2026.12-a",
  items: [
    { id: "g0001", en: "Giving something with the left hand.", fr: "Donner quelque chose de la main gauche.", ar: "إعطاء شيء باليد اليسرى." },
    ...
  ]
};
```

- `id` must be unique and never reused. Answers are stored against it.
- Give text in `en`, `fr` and `ar` where you can. If a translation is missing, the page shows another language and labels it "not yet translated".
- To take an item out, add `retired: true` rather than deleting it, so old answers stay interpretable.
- Bump `SET_VERSION` whenever the list changes. It is saved with every submission.

Until there are items, the grid step says "No taboos to show yet". Participants can still consent and fill in their culture, and it's saved on their device for when the list goes live.

## How the grid works

- **Rounds.** Each round shows up to `BATCH_SIZE` taboos (25 by default; `0` shows all). After submitting, people can do another round with taboos they haven't seen. Each taboo is shown to a participant only once.
- **Random order per person.** Each participant gets their own shuffled order, kept on their device, so position effects average out and the taboos are covered evenly. When you add taboos later, they're added to the end of each person's queue in random order.
- **Every item needs an answer.** "Not sure" is always available, so nobody is forced to guess.
- **Linked to the Taboo form.** If someone already did the Taboo form on the same device, Grid picks up their participant ID and profile (they still give consent again) and tells them so. `?uid=AT-XXXX-XX` pre-fills an ID.
- **Same offline safety as the Taboo form:** autosave, an outbox that retries failed submissions, submission IDs so retries never duplicate, and a honeypot field against bots.

Recruitment links work the same way: `?ref=CODE` tags submissions and `?lang=fr` / `?lang=ar` picks the language.

## Setup (about 5 minutes: no new repo, token, or deployment)

`config.js` already points at the Taboo form's relay. That relay only accepts Grid answers once it is running the updated code:

1. **Update the relay.** Open the existing AfriTaboo project at [script.google.com](https://script.google.com) and replace its code with the current `../taboo/backend/Code.gs`. Then **Deploy → Manage deployments → Edit → Version: New version → Deploy**. This keeps the same `/exec` URL, so the Taboo form carries on working. Its Script properties (token, repo) stay as they are.
2. **Update the data repo.** Copy `../taboo/backend/data-repo/scripts/build_grid_exports.py` and the updated `../taboo/backend/data-repo/.github/workflows/build-exports.yml` into `AfriTabooBench`, and push.
3. **Test.** Push this site, submit one round on `/grid/`, and check that `grid/submissions/AT-…/….json` appears in `AfriTabooBench`, then `grid/exports/` about a minute later. Delete the test folder afterwards.

Until step 1 is done, Grid submissions are refused and stay queued on the participant's device, which retries them later. To try the page without sending anything, set `ENDPOINT: ""` (local test mode: answers stay in the browser and can be downloaded as JSON).

## What lands in the data repo

```
grid/submissions/<participant-id>/<submission-id>.json   one file per round, never overwritten
grid/exports/responses.csv         one row per answer, participant attributes attached (is_latest marks the answer that counts)
grid/exports/taboo_summary.csv     per taboo: yes / no / not sure, share of "yes" among yes+no, number of countries
grid/exports/taboo_by_country.csv  the same, split by country
grid/exports/participants.csv      one row per participant
grid/exports/submissions.csv       audit log and feedback
grid/exports/SUMMARY.md            headline counts and the least-answered taboos
```

Participant IDs are shared with the Taboo form, so `grid/exports/*.csv` joins to `exports/*.csv` on `user_id`. To withdraw someone, delete `grid/submissions/<their ID>/` as well as `submissions/<their ID>/`.

## What each submission contains

**Participant:** the same culture questions as the Taboo form: country, time lived there, ethnic group(s), languages (first language first), religion(s), and optionally region, age band, urban or rural upbringing, and gender.

**Each answer:** `taboo_id`, `answer` (`yes` / `no` / `unsure`), the language and exact text that was shown, its position in the round, seconds taken, and how many times the person changed their answer.

**Metadata:** round number, round size, taboo set version, form version, UI language, recruiter code, device type, and whether the ID came from the Taboo form.

## Before launch

- [ ] Add the taboos to `taboos.js` (with French and Arabic where possible) and set `SET_VERSION`.
- [ ] Update the relay and the data repo (above), and send a test round.
- [ ] Add `CONTACT_EMAIL` in `config.js`.
- [ ] Have native speakers review the French (`i18n.js`) and Arabic (`i18n-ar.js`) text.
- [ ] Pilot with a few people, then bump `FORM_VERSION` if you change any questions.
