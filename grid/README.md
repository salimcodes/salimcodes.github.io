# AfriTaboo Grid: "Is this a taboo in your culture?"

Live at `https://salimoyinlola.com/grid/` once pushed. It's a static page with no build step, set up the same way as the Taboo form in `../taboo/`. People describe their culture once, then go through a list of taboos and answer **Yes / No / Not sure** for each one.

Answers are stored in a **private GitHub repository** (suggested name `salimcodes/AfriTabooGrid`) through its own Google Apps Script relay:

```
participant's browser ──POST──▶ Apps Script (holds the GitHub token) ──commit──▶ private repo AfriTabooGrid
                                                                                  └─ GitHub Action rebuilds exports/*.csv
```

Keep it separate from `AfriTabooBench` and from this website repo. This repo is public, and participants' ethnicity and religion must not end up here.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page: welcome and consent → your culture → the grid → thank-you |
| `app.js` | Logic: profile, grid, rounds, autosave, submission queue |
| `taboos.js` | **The taboos to show.** Empty for now; see "Adding taboos" below |
| `config.js` | Backend URL, contact email, form version, round size |
| `data.js` | Countries, ethnic-group and language suggestions, religions (copied from `../taboo/data.js`) |
| `i18n.js` | Interface text in English and French |
| `i18n-ar.js` | Interface text in Arabic (the page switches to right-to-left) |
| `styles.css` | Taboo form styles plus the grid styles at the end |
| `backend/Code.gs` | Apps Script relay: validates each submission and commits it to the private repo |
| `backend/data-repo/` | Starter files to copy into the private data repo (exports builder and workflow) |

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

## Setup (about 10 minutes, same steps as the Taboo form)

1. **Private data repo.** Create a private repo `salimcodes/AfriTabooGrid`. Copy in the contents of `backend/data-repo/` (including `.github/`) and an empty `submissions/` folder (add a `.gitkeep`).
2. **Token.** GitHub → Settings → Developer settings → Fine-grained tokens. Give it access to **only** `AfriTabooGrid`, with **Contents: Read and write**, and an expiry date after data collection ends.
3. **Relay.** At [script.google.com](https://script.google.com) create a **new** project (don't reuse the Taboo one) and paste in `backend/Code.gs`. Under Project Settings → Script properties, set `GITHUB_TOKEN` and `GITHUB_REPO` = `salimcodes/AfriTabooGrid`. Run `testGitHub` and confirm the log says both "Read OK" and "Write OK". Then Deploy → New deployment → Web app, with *Execute as: Me* and *Who has access: Anyone*, and copy the `/exec` URL.
4. **Connect.** Paste the URL into `config.js` → `ENDPOINT` and push. Submit one test round, check that `submissions/AT-…/….json` appears and `exports/` rebuilds, then delete the test folder.

Until `ENDPOINT` is set, the page runs in **local test mode**: answers stay in the browser and can be downloaded as JSON.

## What each submission contains

**Participant:** the same culture questions as the Taboo form: country, time lived there, ethnic group(s), languages (first language first), religion(s), and optionally region, age band, urban or rural upbringing, and gender.

**Each answer:** `taboo_id`, `answer` (`yes` / `no` / `unsure`), the language and exact text that was shown, its position in the round, seconds taken, and how many times the person changed their answer.

**Metadata:** round number, round size, taboo set version, form version, UI language, recruiter code, device type, and whether the ID came from the Taboo form.

## Before launch

- [ ] Add the taboos to `taboos.js` (with French and Arabic where possible) and set `SET_VERSION`.
- [ ] Create the private repo, token and relay (above), set `ENDPOINT`, and send a test round.
- [ ] Add `CONTACT_EMAIL` in `config.js`.
- [ ] Have native speakers review the French (`i18n.js`) and Arabic (`i18n-ar.js`) text.
- [ ] Pilot with a few people, then bump `FORM_VERSION` if you change any questions.
