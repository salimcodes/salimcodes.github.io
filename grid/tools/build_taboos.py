#!/usr/bin/env python3
"""Build the Grid's taboo list from the Phase 1 taboo export, plus a review and an analysis.

    python grid/tools/build_taboos.py "grid/taboos - taboos.csv.csv"

Inputs
  the Phase 1 export (one row per taboo, WITH participant attributes; never commit it)
  grid/tools/grid_items.csv   the editorial decisions, one row per grid item:
      item_id           the Phase 1 taboo_id; with -1 / -2 when one taboo was split in two
      action            show | remove
      grid_text         the short action wording shown on the page, in English ("Eating eggs")
      grid_text_fr      the same wording in French, shown when the page is in French (falls back to English)
      grid_text_ar      the same wording in Arabic, shown when the page is in Arabic (falls back to English)
      categories        tags for the item, "; "-separated, main category first (food, respect, pregnancy ...).
                        Used by the analysis and the exports instead of the Phase 1 themes.
      source_taboo_ids  the Phase 1 taboo(s) behind it, "; "-separated (several = merged)
      attention_check   1 = planted twice in a set, to check people aren't answering at random
      set               optional: the fixed set (1, 2 ...) the item is in. If every shown item has one, these
                        sets are used as they are; if the column is empty, the items are dealt out automatically.
      note              why it was merged / split / removed, or what it was kept apart from

Outputs
  grid/taboos.js                                   what the page shows (public: taboo text only)
  taboo/backend/data-repo/grid/items.csv           one row per grid item, for the exports
  taboo/backend/data-repo/grid/taboos.csv          one row per Phase 1 taboo: what happened to it
  grid/review/  (gitignored: uses contributors' country and religion)
      REVIEW.md      merged, split, removed, flagged translations, attention checks
      ANALYSIS.md    the grid by source country, culture, religion and theme
      items_analysis.csv

Only Phase 1 rows whose Pick is "Y" or "Y (NC)" are used. Every one of them must have a decision in
grid_items.csv: a picked taboo with no row is shown with its English text and reported as undecided.
Sets: the items are split into fixed sets of SET_SIZES (the last set takes the rest), the same for
everyone and done in the same order. Items are dealt out by main category, in proportion to each set's
size, so each set gets a similar mix; attention check i goes to set i.
The page shuffles the order inside a set for each person.
SET_VERSION is a content hash, so re-run after any change and bump nothing by hand.
Standard library only.
"""
import csv
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ITEMS_IN = ROOT / "grid" / "tools" / "grid_items.csv"
JS_OUT = ROOT / "grid" / "taboos.js"
DATA = ROOT / "taboo" / "backend" / "data-repo" / "grid"
REVIEW = ROOT / "grid" / "review"
SET_SIZES = [50]  # taboos in each set; one more set takes whatever is left (88 taboos: 50 + 38)

# Taboo-level columns copied into the data-repo files. No user_id, submission_id or p_* columns:
# taboo/backend/data-repo/ sits in this public repo.
META = ["source_type", "primary_theme", "themes", "scope", "belongs_to", "strength", "applies_to", "consequence", "citation"]
COUNTRIES = ["Nigeria", "Benin", "South Africa", "Cameroon", "Kenya", "Madagascar", "Ghana", "Senegal", "Sudan", "Togo",
             "Congo (DRC)", "Malawi", "Lesotho", "Botswana", "Eswatini", "Uganda", "Tanzania", "Ethiopia", "Egypt", "Morocco"]
RELIGION = {"christian_pentecostal": "Christian (Pentecostal)", "christian_catholic": "Christian (Catholic)",
            "christian_protestant": "Christian (Protestant)", "christian_orthodox": "Christian (Orthodox)",
            "christian_other": "Christian (other)", "islam_sunni": "Muslim (Sunni)", "islam_shia": "Muslim (Shia)",
            "islam_other": "Muslim (other)", "traditional": "Traditional African religion", "none": "No religion",
            "other": "Other", "prefer_not": "Prefer not to say"}


def clean(s):
    return " ".join(str(s or "").split())


def split(s):
    return [x.strip() for x in str(s or "").split(";") if x.strip()]


def picked(r):
    return clean(r.get("Pick")).upper() in ("Y", "Y (NC)")


def english(r):
    lang = (clean(r["text_language"]) or "English").lower()
    return clean(r["text"]) if lang == "english" else clean(r.get("translation_en"))


def culture(b):
    """'Yoruba – Ilé Òkè compound', 'Yoruba (Nigeria)' -> 'Yoruba'; keeps 'Akan (Fante)'."""
    b = re.split(r"\s+[–-]\s+", clean(b))[0]
    b = re.sub(r"\s*\((%s)\)$" % "|".join(map(re.escape, COUNTRIES)), "", b)
    return b or "(not given)"


def country(r):
    c = clean(r.get("p_country"))
    return clean(r.get("p_country_other")) if c == "Other" else (c or "(not given)")


def religions(r):
    ids = split(r.get("p_religions"))
    if not ids:
        return ["(not recorded: researcher entry)" if clean(r.get("source_type")) != "participant" else "(not given)"]
    return [RELIGION.get(x, x) for x in ids]


def broad(rel):
    return rel.split(" (")[0] if rel.startswith(("Christian", "Muslim")) else rel


def write_csv(path, rows, fields=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as fh:
        w = csv.DictWriter(fh, fieldnames=fields or list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def table(title, counter, total, note=""):
    out = [f"### {title}", ""] + ([note, ""] if note else []) + ["| | items | share |", "|---|---:|---:|"]
    out += [f"| {k} | {v} | {v / total:.0%} |" for k, v in counter.most_common()]
    return out + [""]


def deal_sets(shown, checks, main_cat):
    """Fixed sets: deal the non-check items out by main category (largest categories first), so each
    set gets a similar mix; set i also gets attention check i. Deterministic: same input, same sets."""
    rest = len(shown) - sum(SET_SIZES)
    targets = SET_SIZES + ([rest] if rest > 0 else [])
    sets = [[] for _ in targets]
    for i, c in enumerate(checks):
        sets[i % len(sets)].append(c)
    by_cat = defaultdict(list)
    for d in shown:
        if d["item_id"] not in checks:
            by_cat[main_cat[d["item_id"]]].append(d["item_id"])
    for cat in sorted(by_cat, key=lambda c: (-len(by_cat[c]), c)):
        for iid in sorted(by_cat[cat]):
            # the set that is least full for its size, among those not yet full
            open_ = [i for i in range(len(sets)) if len(sets[i]) < targets[i]] or list(range(len(sets)))
            sets[min(open_, key=lambda i: (len(sets[i]) / targets[i], i))].append(iid)
    return sets


def main(src):
    rows = [r for r in csv.DictReader(open(src, encoding="utf-8-sig")) if clean(r.get("taboo_id"))]
    by_id = {clean(r["taboo_id"]): r for r in rows}
    decisions = [{k: (v or "").strip() for k, v in d.items()} for d in csv.DictReader(open(ITEMS_IN, encoding="utf-8-sig"))]

    problems, decided = [], defaultdict(list)
    for d in decisions:
        d["sources"] = split(d["source_taboo_ids"])
        for s in d["sources"]:
            if s not in by_id:
                problems.append(f"{d['item_id']}: source {s} is not in the Phase 1 export")
            decided[s].append(d)
    # Picked taboos with no decision yet: show them with their English text and report them.
    for tid, r in by_id.items():
        if picked(r) and tid not in decided:
            d = {"item_id": tid, "action": "show", "grid_text": english(r), "sources": [tid], "attention_check": "0",
                 "note": "UNDECIDED: not in grid_items.csv yet, shown with its Phase 1 English text", "source_taboo_ids": tid}
            decisions.append(d)
            decided[tid].append(d)
    no_english = [tid for tid, r in by_id.items() if picked(r) and not english(r)]

    shown = [d for d in decisions if d["action"] == "show" and all(s in by_id for s in d["sources"])]
    checks = [d["item_id"] for d in shown if d.get("attention_check") == "1"]
    main_cat = {d["item_id"]: (split(d.get("categories")) or ["~"])[0] for d in shown}

    # Sets pinned in grid_items.csv (the `set` column) win over the automatic deal below.
    pinned = {d["item_id"]: d.get("set", "") for d in shown}
    if all(v.strip().isdigit() for v in pinned.values()):
        nums = sorted({int(v) for v in pinned.values()})
        sets = [sorted(i for i, v in pinned.items() if int(v) == n) for n in nums]
        checks = [c for st in sets for c in st if c in checks]  # check i is the one in set i
        problems += [f"set {i + 1} has {sum(c in st for c in checks)} attention checks (expected 1)"
                     for i, st in enumerate(sets) if sum(c in st for c in checks) != 1]
    else:
        if any(v.strip() for v in pinned.values()):
            problems.append("some shown items have a `set` and some don't: dealing all of them out automatically")
        sets = deal_sets(shown, checks, main_cat)

    # ---- the page
    items = [{"id": d["item_id"], "lang": "en", "text": d["grid_text"] or english(by_id[d["sources"][0]])} for d in shown]
    # SET_VERSION hashes the English set only, so adding or fixing a translation doesn't change it.
    set_version = "p1-" + hashlib.sha1(json.dumps([items, checks, sets], ensure_ascii=False).encode()).hexdigest()[:8]
    for d, it in zip(shown, items):
        for l in ("fr", "ar"):
            if d.get("grid_text_" + l):
                it[l] = d["grid_text_" + l]
    body = "[\n" + ",\n".join("    " + json.dumps(it, ensure_ascii=False) for it in items) + "\n  ]"
    JS_OUT.write_text(
        "/*\n"
        " * The taboos shown in the grid. GENERATED by grid/tools/build_taboos.py from the Phase 1 export\n"
        " * and grid/tools/grid_items.csv: don't edit by hand, change grid_items.csv and re-run the script.\n"
        " * id: the Phase 1 taboo_id (with -1 / -2 when one taboo was split). text: the short action wording\n"
        " * in English; fr / ar: the same wording in French / Arabic, shown in that interface language.\n"
        " * checks: attention checks, each shown twice in one set (the second time as <id>#repeat).\n"
        " * sets: the fixed sets, done in this order; everyone gets the same taboos in each set, in their own\n"
        " *       random order. Set i holds attention check i.\n"
        " */\n"
        "window.AFRITABOO_GRID_TABOOS = {\n"
        f"  SET_VERSION: {json.dumps(set_version)},\n"
        f"  checks: {json.dumps(checks)},\n"
        "  sets: [\n" + ",\n".join("    " + json.dumps(st) for st in sets) + "\n  ],\n"
        f"  items: {body}\n"
        "};\n", encoding="utf-8")

    # ---- data repo: one row per grid item, one row per Phase 1 taboo
    def joined(srcs, k):
        return "; ".join(dict.fromkeys(v for s in srcs for v in split(by_id[s].get(k))))

    set_of = {x: i + 1 for i, st in enumerate(sets) for x in st}
    item_rows = [{"item_id": d["item_id"], "grid_text": it["text"], "grid_text_fr": it.get("fr", ""), "grid_text_ar": it.get("ar", ""), "set": set_of.get(d["item_id"], ""), "attention_check": int(d.get("attention_check") == "1"),
                  "source_taboo_ids": "; ".join(d["sources"]), "n_sources": len(d["sources"]), "note": d.get("note", ""),
                  "text_en": " | ".join(english(by_id[s]) for s in d["sources"]),
                  "cultures": "; ".join(dict.fromkeys(culture(by_id[s].get("belongs_to")) for s in d["sources"])),
                  "category": (split(d.get("categories")) or [""])[0], "categories": "; ".join(split(d.get("categories"))),
                  **{"phase1_" + k: joined(d["sources"], k) for k in ["primary_theme", "themes"]},
                  **{k: joined(d["sources"], k) for k in ["belongs_to", "source_type", "strength", "scope"]}}
                 for d, it in zip(shown, items)]
    write_csv(DATA / "items.csv", item_rows)

    taboo_rows = []
    for tid, r in by_id.items():
        ds = decided.get(tid, [])
        if not picked(r):
            status = "not_picked"
        elif any(d["action"] == "remove" for d in ds):
            status = "removed"
        elif any(len(d["sources"]) > 1 for d in ds):
            status = "merged"
        elif len(ds) > 1:
            status = "split"
        else:
            status = "shown"
        taboo_rows.append({"taboo_id": tid, "pick": clean(r.get("Pick")), "status": status,
                           "grid_item_ids": "; ".join(d["item_id"] for d in ds if d["action"] == "show"),
                           "note": " / ".join(dict.fromkeys(d.get("note", "") for d in ds if d.get("note"))),
                           "text": str(r["text"] or "").strip(), "text_language": clean(r["text_language"]) or "English",
                           "text_en": english(r), **{k: clean(r.get(k)) for k in META}})
    write_csv(DATA / "taboos.csv", taboo_rows)

    # ---- review (gitignored)
    text_of = {d["item_id"]: (d["grid_text"] or "") for d in decisions}
    rv = [f"# Grid review: what was done to the picked taboos", "",
          f"Phase 1 export: {len(rows)} taboos, {sum(map(picked, rows))} picked (Y or Y (NC)). "
          f"The grid shows **{len(shown)} items**, {len(checks)} of them also planted twice as attention checks. "
          f"Set version `{set_version}`.", ""]
    rv += ["## Merged (similar taboos shown once)", ""]
    for d in shown:
        if len(d["sources"]) > 1:
            rv.append(f"- **{d['grid_text']}** (`{d['item_id']}`), from:")
            rv += [f"    - `{s}` ({country(by_id[s])}, {culture(by_id[s].get('belongs_to'))}): {english(by_id[s])}" for s in d["sources"]]
    rv += ["", "## Split (one action at a time)", ""]
    split_src = defaultdict(list)
    for d in shown:
        if re.search(r"-\d$", d["item_id"]):
            split_src[d["sources"][0]].append(d)
    for s, ds in split_src.items():
        rv.append(f"- `{s}`: {english(by_id[s])}")
        rv += [f"    - → **{d['grid_text']}** (`{d['item_id']}`)" for d in ds]
    rv += ["", "## Removed (crime, violence or a violation of human rights)", ""]
    for d in decisions:
        if d["action"] == "remove":
            rv.append(f"- {d['note']}")
            rv += [f"    - `{s}`: {english(by_id[s])}" for s in d["sources"] if s in by_id]
    rv += ["", "## Similar taboos kept apart (check these)", ""]
    rv += [f"- **{d['grid_text']}**: {d['note']}" for d in shown if d.get("note", "").startswith("kept apart")]
    rv += ["", "## English", ""]
    trans = list(dict.fromkeys(s for d in shown for s in d["sources"] if clean(by_id[s]["text_language"]).lower() not in ("english", "")))
    rv.append(f"Every grid item is written in English (shown in French / Arabic when the page is in those languages and grid_items.csv has the translation). {len(trans)} source taboos were given in another language and use "
              f"their English translation:")
    rv += [f"- `{s}` ({clean(by_id[s]['text_language'])}): {english(by_id[s])}" for s in trans]
    rv += ["", "**Flag: picked taboos with an EMPTY English translation:** " +
           (", ".join(f"`{t}`" for t in no_english) if no_english else "none."), ""]
    text_by_id = {it["id"]: it["text"] for it in items}
    rv += ["## Sets (the same for everyone, shuffled per person)", "",
           f"{len(shown)} items in {len(sets)} fixed sets, dealt out by main category. Everyone does set 1 first, then set 2, "
           "and sees the same taboos in each set, in their own random order. Each set also shows its attention check a second time.", ""]
    for i, st in enumerate(sets):
        mix = Counter(main_cat[x] for x in st)
        rv += [f"### Set {i + 1}: {len(st)} taboos + 1 repeat = {len(st) + 1} cards", "",
               "Main categories: " + ", ".join(f"{c} {n}" for c, n in mix.most_common()), ""]
        rv += [f"{j + 1}. {text_by_id[x]}" + (" **(attention check, shown twice)**" if x in checks else "") for j, x in enumerate(st)]
        rv.append("")
    rv += ["## Attention checks (planted twice)", "",
           "Each set has one of these taboos twice: once early in the set and again near the end, with the same wording. "
           "The second copy is sent as `<item_id>#repeat`. The data repo rebuilds `grid/exports/attention_checks.csv` "
           "after every submission, comparing each person's two answers.", ""]
    rv += [f"{i + 1}. **{text_of[c]}** (`{c}`)" for i, c in enumerate(checks)]
    undecided = [d for d in shown if d.get("note", "").startswith("UNDECIDED")]
    if undecided or problems:
        rv += ["", "## Needs attention", ""] + [f"- {d['note']}: `{d['item_id']}` {d['grid_text']}" for d in undecided] + [f"- {p}" for p in problems]
    REVIEW.mkdir(parents=True, exist_ok=True)
    (REVIEW / "REVIEW.md").write_text("\n".join(rv) + "\n", encoding="utf-8")

    # ---- analysis of what is left (gitignored: contributors' country and religion)
    n = len(shown)
    c_country, c_culture, c_rel, c_rel_broad, c_theme, c_primary, c_type = (Counter() for _ in range(7))
    country_theme = defaultdict(Counter)
    an_rows = []
    for d in shown:
        srcs = [by_id[s] for s in d["sources"]]
        ctry = sorted({country(r) for r in srcs})
        cult = sorted({culture(r.get("belongs_to")) for r in srcs})
        rels = sorted({x for r in srcs for x in religions(r)})
        tags = split(d.get("categories")) or ["(untagged)"]
        themes, prim = sorted(set(tags)), tags[0]
        c_country.update(ctry); c_culture.update(cult); c_rel.update(rels); c_rel_broad.update({broad(x) for x in rels})
        c_theme.update(themes); c_primary[prim] += 1
        c_type.update({clean(r.get("source_type")) or "?" for r in srcs})
        for c in ctry:
            country_theme[c][prim] += 1
        an_rows.append({"item_id": d["item_id"], "grid_text": d["grid_text"], "countries": "; ".join(ctry), "cultures": "; ".join(cult),
                        "religions": "; ".join(rels), "category": prim, "categories": "; ".join(tags),
                        "source_type": "; ".join(sorted({clean(r.get("source_type")) for r in srcs})), "n_sources": len(srcs)})
    write_csv(REVIEW / "items_analysis.csv", an_rows)
    multi = "A merged item counts once for each value its sources have, so a column can add up to more than the total."
    an = ["# Grid analysis: the taboos left in the grid", "",
          f"{n} grid items, built from {sum(len(d['sources']) for d in shown)} Phase 1 taboos. "
          "Country, religion and culture describe **where each taboo came from** (the person who submitted it, "
          "and the culture they said it belongs to), not who will answer the grid. " + multi, ""]
    an += table("By source country", c_country, n, "Country of the person who submitted the taboo.")
    an += table("By source culture", c_culture, n, "The culture the taboo was said to belong to (`belongs_to`), lightly normalised (e.g. 'Yoruba (Nigeria)' and 'Yoruba – Ilé Òkè compound' → Yoruba).")
    an += table("By religion of the contributor (broad)", c_rel_broad, n, "Researcher entries (taboos typed in from fieldwork or literature) have no religion recorded.")
    an += table("By religion of the contributor (detailed)", c_rel, n)
    an += table("By category: main category", c_primary, n, "One per item: the first tag in grid_items.csv.")
    an += table("By category: every tag", c_theme, n, "Every tag on the item (most have two or three), so the column adds up to more than the total.")
    an += ["### Items in each category", ""]
    for tg, _ in c_theme.most_common():
        its = [r["grid_text"] for r in an_rows if tg in r["categories"].split("; ")]
        an += [f"**{tg}** ({len(its)}): " + "; ".join(its), ""]
    an += table("By source type", c_type, n)
    themes_cols = [t for t, _ in c_primary.most_common()]
    an += ["### Main category by source country", "", "| country | " + " | ".join(themes_cols) + " | total |",
           "|---|" + "---:|" * (len(themes_cols) + 1)]
    for c, _ in c_country.most_common():
        an.append(f"| {c} | " + " | ".join(str(country_theme[c][t] or "") for t in themes_cols) + f" | {sum(country_theme[c].values())} |")
    (REVIEW / "ANALYSIS.md").write_text("\n".join(an) + "\n", encoding="utf-8")

    for p in problems:
        print("PROBLEM:", p)
    if undecided:
        print(f"WARNING: {len(undecided)} picked taboos have no decision in grid_items.csv (see grid/review/REVIEW.md)")
    if no_english:
        print(f"FLAG: {len(no_english)} picked taboos have no English translation: " + ", ".join(no_english))
    print(f"{len(rows)} rows, {sum(map(picked, rows))} picked -> {len(shown)} grid items, {len(checks)} attention checks, set {set_version}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
