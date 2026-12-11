#!/usr/bin/env python3
"""Rebuild the Grid form exports from grid/submissions/<user_id>/<submission_id>.json.

The Grid form (Phase 2, salimoyinlola.com/grid) shows taboos collected in Phase 1 and asks, for
each one, how the participant's culture sees it, on a five-point scale:

    strongly_forbidden (-2) · frowned_upon (-1) · neutral (0) · encouraged (+1) · expected (+2)

plus "unsure", which is kept off the scale (no score). It shares this repo with the Taboo form
but keeps its files under grid/.

Input:
  grid/submissions/<user_id>/<submission_id>.json   written by the relay, never edited
  grid/taboos.csv                                   the taboo list shown in the grid (one row per
                                                    taboo_id, built by grid/tools/build_taboos.py in
                                                    the website repo); used to attach text and
                                                    Phase 1 metadata. Optional.
Writes:
  grid/exports/responses.csv         one row per answer (taboo x participant), participant attributes attached
  grid/exports/taboo_summary.csv     one row per taboo in grid/taboos.csv: counts per answer, mean score, agreement
  grid/exports/taboo_by_country.csv  one row per taboo x country
  grid/exports/participants.csv      one row per participant (latest profile + counts)
  grid/exports/submissions.csv       one row per submission (audit log, feedback)
  grid/exports/SUMMARY.md            headline counts

Someone who typed their participant ID on the Grid and already has a profile on file skips the
"your culture" page; their submissions carry meta.profile_on_file = true and an empty participant
block. Their attributes are filled in here from their latest profile: an earlier Grid submission
or their Taboo form submission (submissions/<user_id>/*.json).

If a participant answers the same taboo more than once (e.g. a retry with a new device),
only their latest answer counts in the summaries; responses.csv keeps every row and marks
the one that counts with is_latest = 1. Answers on the old yes / no scale (schema 1, from
before the five-point scale) stay in responses.csv but are left out of the summaries.

Standard library only. Run from the repo root:  python scripts/build_grid_exports.py
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean, pstdev

ROOT = Path(__file__).resolve().parent.parent
SUB = ROOT / "grid" / "submissions"
PHASE1_SUB = ROOT / "submissions"
OUT = ROOT / "grid" / "exports"
CATALOG = ROOT / "grid" / "taboos.csv"

SCALE = {"strongly_forbidden": -2, "frowned_upon": -1, "neutral": 0, "encouraged": 1, "expected": 2}
ANSWERS = list(SCALE) + ["unsure"]

P_FIELDS = ["country", "country_other", "years_in_country", "ethnic_groups", "ethnic_prefer_not", "languages",
            "first_language", "religions", "religion_detail", "religion_raised", "region", "age_band", "settlement", "gender"]
R_FIELDS = ["answer", "scale_value", "shown_lang", "shown_text", "position", "sec", "changes", "answered_at"]
CAT_FIELDS = ["grid_text", "text_en", "text", "text_language", "source_type", "primary_theme", "belongs_to", "strength"]


def j(v):
    v = "; ".join(v) if isinstance(v, list) else ("" if v is None else v)
    # Stop spreadsheet apps from executing user text as a formula.
    if isinstance(v, str) and v[:1] in ("=", "+", "-", "@", "\t", "\r"):
        v = "'" + v
    return v


def load():
    records = []
    for f in sorted(SUB.glob("*/*.json")):
        try:
            records.append(json.loads(f.read_text(encoding="utf-8")))
        except Exception as e:  # keep going; report the bad file
            print(f"skip {f}: {e}", file=sys.stderr)
    records.sort(key=lambda r: r.get("received_at", ""))
    return records


def load_profiles(grid_records):
    """user_id -> latest profile that has a country, from the Taboo form and the Grid."""
    dated = []
    for f in PHASE1_SUB.glob("*/*.json"):
        try:
            r = json.loads(f.read_text(encoding="utf-8"))
        except Exception:
            continue
        dated.append(r)
    dated += grid_records
    profiles = {}
    for r in sorted(dated, key=lambda r: r.get("received_at", "")):
        p = r.get("participant") or {}
        if p.get("country"):
            profiles[r.get("user_id")] = p
    return profiles


def load_catalog():
    if not CATALOG.exists():
        print(f"note: {CATALOG.relative_to(ROOT)} not found; summaries will lack taboo metadata", file=sys.stderr)
        return {}
    with CATALOG.open(encoding="utf-8-sig", newline="") as fh:
        return {r["taboo_id"]: r for r in csv.DictReader(fh) if r.get("taboo_id")}


def write_csv(path, header, rows):
    # utf-8-sig so Excel opens accented and non-Latin text correctly
    with path.open("w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)


def country(p):
    return (p.get("country_other") if p.get("country") == "Other" else p.get("country")) or "?"


COUNT_COLS = ["n"] + ANSWERS + ["n_scored", "mean_score", "sd_score", "share_forbidden_or_frowned", "modal_answer"]


def counts_row(c):
    """c: Counter of answers. mean_score runs from -2 (strongly forbidden) to +2 (expected)."""
    n = sum(c[a] for a in ANSWERS)
    scores = [SCALE[a] for a in SCALE for _ in range(c[a])]
    scored = len(scores)
    modal = max(ANSWERS, key=lambda a: c[a]) if n else ""
    return ([n] + [c[a] for a in ANSWERS] +
            [scored,
             round(mean(scores), 3) if scored else "",
             round(pstdev(scores), 3) if scored > 1 else "",
             round((c["strongly_forbidden"] + c["frowned_upon"]) / scored, 3) if scored else "",
             modal])


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    records = load()
    catalog = load_catalog()
    profiles = load_profiles(records)

    # Latest answer per (participant, taboo); records are sorted oldest first.
    latest = {}
    for r in records:
        for x in r.get("responses", []):
            latest[(r.get("user_id"), x.get("taboo_id"))] = r.get("submission_id")

    resp_rows, participants, sub_rows = [], {}, []
    by_taboo, by_taboo_country, texts = defaultdict(Counter), defaultdict(Counter), {}
    old_scale = 0
    for r in records:
        p, m, uid, sid = r.get("participant", {}), r.get("meta", {}), r.get("user_id", ""), r.get("submission_id")
        if not p.get("country"):  # profile on file: use the one they gave before
            p = profiles.get(uid, p)
        for x in r.get("responses", []):
            tid, ans = x.get("taboo_id"), x.get("answer")
            is_latest = latest.get((uid, tid)) == sid
            if "scale_value" not in x:
                x["scale_value"] = SCALE.get(ans, "")
            resp_rows.append([sid, tid, uid, r.get("received_at"), int(is_latest)]
                             + [j(x.get(k)) for k in R_FIELDS]
                             + [j(p.get(k)) for k in P_FIELDS]
                             + [m.get("ui_lang", ""), m.get("ref", ""), m.get("round", ""), r.get("set_version", ""), r.get("form_version", "")])
            if x.get("shown_lang") == "en" or tid not in texts:
                texts[tid] = x.get("shown_text", "")
            if ans not in ANSWERS:
                old_scale += 1
                continue
            if is_latest:
                by_taboo[tid][ans] += 1
                by_taboo_country[(tid, country(p))][ans] += 1
        prev = participants.get(uid, {"first_seen": r.get("received_at"), "n_sub": 0, "n_resp": 0})
        participants[uid] = {**prev, "last_seen": r.get("received_at"), "n_sub": prev["n_sub"] + 1,
                             "n_resp": prev["n_resp"] + len(r.get("responses", [])), "p": p, "ref": m.get("ref", ""),
                             "imported": m.get("imported_from_taboo_form", False)}
        sub_rows.append([sid, uid, r.get("received_at"), len(r.get("responses", [])), r.get("feedback", ""),
                         m.get("round"), m.get("duration_sec"), m.get("device"), m.get("ui_lang"), m.get("ref"),
                         r.get("set_version"), r.get("form_version")])

    write_csv(OUT / "responses.csv",
              ["submission_id", "taboo_id", "user_id", "received_at", "is_latest"] + R_FIELDS + ["p_" + k for k in P_FIELDS]
              + ["ui_lang", "ref", "round", "set_version", "form_version"], resp_rows)

    # Every taboo in the grid gets a row, answered or not, so coverage gaps are visible.
    in_grid = [tid for tid, c in catalog.items() if c.get("in_grid", "1") == "1"]
    all_ids = sorted(set(in_grid) | set(by_taboo))
    n_countries = Counter(tid for (tid, _ctry) in by_taboo_country)

    def cat(tid, k):
        c = catalog.get(tid, {})
        return j(c.get(k, "")) if c else (j(texts.get(tid, "")) if k == "text_en" else "")

    write_csv(OUT / "taboo_summary.csv", ["taboo_id"] + CAT_FIELDS + COUNT_COLS + ["n_countries"],
              [[tid] + [cat(tid, k) for k in CAT_FIELDS] + counts_row(by_taboo[tid]) + [n_countries[tid]] for tid in all_ids])
    write_csv(OUT / "taboo_by_country.csv", ["taboo_id", "grid_text", "text_en", "belongs_to", "country"] + COUNT_COLS,
              [[tid, cat(tid, "grid_text"), cat(tid, "text_en"), cat(tid, "belongs_to"), ctry] + counts_row(c)
               for (tid, ctry), c in sorted(by_taboo_country.items())])
    write_csv(OUT / "participants.csv",
              ["user_id", "first_seen", "last_seen", "n_submissions", "n_responses"] + P_FIELDS + ["ref", "imported_from_taboo_form"],
              [[u, v["first_seen"], v["last_seen"], v["n_sub"], v["n_resp"]] + [j(v["p"].get(k)) for k in P_FIELDS]
               + [v["ref"], int(bool(v["imported"]))] for u, v in participants.items()])
    write_csv(OUT / "submissions.csv",
              ["submission_id", "user_id", "received_at", "n_responses", "feedback", "round", "duration_sec", "device",
               "ui_lang", "ref", "set_version", "form_version"], sub_rows)

    # Summary
    by_country = Counter(country(v["p"]) for v in participants.values())
    answers = Counter()
    for c in by_taboo.values():
        answers.update(c)
    coverage = sorted(all_ids, key=lambda tid: (sum(by_taboo[tid].values()), tid))

    def table(title, counter, unit):
        lines = [f"### {title}", "", f"| | {unit} |", "|---|---:|"]
        lines += [f"| {k} | {n} |" for k, n in counter.most_common()]
        return "\n".join(lines) + "\n"

    labels = {"strongly_forbidden": "strongly forbidden", "frowned_upon": "frowned upon", "neutral": "neutral",
              "encouraged": "encouraged", "expected": "expected", "unsure": "not sure"}
    summary = [
        "# AfriTaboo Grid: data summary", "",
        f"- **Participants:** {len(participants)}"
        f" ({sum(1 for v in participants.values() if v['imported'])} also did the Taboo form on the same device)",
        f"- **Answers (latest per person and taboo):** {sum(answers.values())}",
        "  " + " · ".join(f"{labels[a]}: {answers[a]}" for a in ANSWERS),
        f"- **Taboos in the grid:** {len(in_grid)} · answered at least once: {sum(1 for t in in_grid if by_taboo[t])}",
        f"- **Submissions:** {len(records)}",
        f"- **Last submission:** {records[-1]['received_at'] if records else '—'}", "",
    ]
    if old_scale:
        summary += [f"_{old_scale} answers on the old yes / no scale are in responses.csv but not in the summaries._", ""]
    summary += [
        table("Participants by country", by_country, "participants"),
        "### Least-answered taboos", "",
        "| taboo_id | text | answers |", "|---|---|---:|",
        *[f"| {tid} | {(cat(tid, 'grid_text') or cat(tid, 'text_en'))[:80].replace('|', '/')} | {sum(by_taboo[tid].values())} |" for tid in coverage[:15]], "",
    ]
    (OUT / "SUMMARY.md").write_text("\n".join(summary), encoding="utf-8")
    print(f"{len(records)} submissions, {len(participants)} participants, {len(resp_rows)} responses, "
          f"{sum(1 for c in by_taboo.values() if c)} taboos answered of {len(in_grid)} in the grid")


if __name__ == "__main__":
    main()
