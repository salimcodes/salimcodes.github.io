#!/usr/bin/env python3
"""Rebuild the Grid form exports from grid/submissions/<user_id>/<submission_id>.json.

The Grid form ("is this a taboo in your culture?", salimoyinlola.com/grid) shares this repo with
the Taboo form but keeps its files under grid/. Writes:
  grid/exports/responses.csv         one row per answer (taboo x participant), participant attributes attached
  grid/exports/taboo_summary.csv     one row per taboo: yes / no / not-sure counts and share of "yes"
  grid/exports/taboo_by_country.csv  one row per taboo x country
  grid/exports/participants.csv      one row per participant (latest profile + counts)
  grid/exports/submissions.csv       one row per submission (audit log, feedback)
  grid/exports/SUMMARY.md            headline counts

If a participant answers the same taboo more than once (e.g. a retry with a new device),
only their latest answer counts in the summaries; responses.csv keeps every row and marks
the one that counts with is_latest = 1.

Standard library only. Run from the repo root:  python scripts/build_grid_exports.py
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUB = ROOT / "grid" / "submissions"
OUT = ROOT / "grid" / "exports"
ANSWERS = ["yes", "no", "unsure"]

P_FIELDS = ["country", "country_other", "years_in_country", "ethnic_groups", "ethnic_prefer_not", "languages",
            "first_language", "religions", "religion_detail", "religion_raised", "region", "age_band", "settlement", "gender"]
R_FIELDS = ["answer", "shown_lang", "shown_text", "position", "sec", "changes", "answered_at"]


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


def write_csv(path, header, rows):
    # utf-8-sig so Excel opens accented and non-Latin text correctly
    with path.open("w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)


def country(p):
    return (p.get("country_other") if p.get("country") == "Other" else p.get("country")) or "?"


def counts_row(c):
    n = sum(c[a] for a in ANSWERS)
    known = c["yes"] + c["no"]
    return [n, c["yes"], c["no"], c["unsure"], round(c["yes"] / known, 3) if known else ""]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    records = load()

    # Latest answer per (participant, taboo); records are sorted oldest first.
    latest = {}
    for r in records:
        for x in r.get("responses", []):
            latest[(r.get("user_id"), x.get("taboo_id"))] = r.get("submission_id")

    resp_rows, participants, sub_rows = [], {}, []
    by_taboo, by_taboo_country, texts = defaultdict(Counter), defaultdict(Counter), {}
    for r in records:
        p, m, uid, sid = r.get("participant", {}), r.get("meta", {}), r.get("user_id", ""), r.get("submission_id")
        for x in r.get("responses", []):
            tid = x.get("taboo_id")
            is_latest = latest.get((uid, tid)) == sid
            resp_rows.append([sid, tid, uid, r.get("received_at"), int(is_latest)]
                             + [j(x.get(k)) for k in R_FIELDS]
                             + [j(p.get(k)) for k in P_FIELDS]
                             + [m.get("ui_lang", ""), m.get("ref", ""), m.get("round", ""), r.get("set_version", ""), r.get("form_version", "")])
            if x.get("shown_lang") == "en" or tid not in texts:
                texts[tid] = x.get("shown_text", "")
            if is_latest:
                by_taboo[tid][x.get("answer")] += 1
                by_taboo_country[(tid, country(p))][x.get("answer")] += 1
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

    COUNT_COLS = ["n", "yes", "no", "unsure", "share_yes_of_yes_no"]
    write_csv(OUT / "taboo_summary.csv", ["taboo_id", "text"] + COUNT_COLS + ["n_countries"],
              [[tid, j(texts.get(tid, ""))] + counts_row(c) + [len({k[1] for k in by_taboo_country if k[0] == tid})]
               for tid, c in sorted(by_taboo.items())])
    write_csv(OUT / "taboo_by_country.csv", ["taboo_id", "country"] + COUNT_COLS,
              [[tid, ctry] + counts_row(c) for (tid, ctry), c in sorted(by_taboo_country.items())])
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
    coverage = sorted(by_taboo.items(), key=lambda kv: sum(kv[1].values()))

    def table(title, counter, unit):
        lines = [f"### {title}", "", f"| | {unit} |", "|---|---:|"]
        lines += [f"| {k} | {n} |" for k, n in counter.most_common()]
        return "\n".join(lines) + "\n"

    summary = [
        "# AfriTaboo Grid: data summary", "",
        f"- **Participants:** {len(participants)}"
        f" ({sum(1 for v in participants.values() if v['imported'])} also did the Taboo form on the same device)",
        f"- **Answers (latest per person and taboo):** {sum(answers.values())}"
        f" · yes: {answers['yes']} · no: {answers['no']} · not sure: {answers['unsure']}",
        f"- **Taboos answered at least once:** {len(by_taboo)}",
        f"- **Submissions:** {len(records)}",
        f"- **Last submission:** {records[-1]['received_at'] if records else '—'}", "",
        table("Participants by country", by_country, "participants"),
        "### Least-answered taboos", "",
        "| taboo_id | answers |", "|---|---:|",
        *[f"| {tid} | {sum(c.values())} |" for tid, c in coverage[:15]], "",
    ]
    (OUT / "SUMMARY.md").write_text("\n".join(summary), encoding="utf-8")
    print(f"{len(records)} submissions, {len(participants)} participants, {len(resp_rows)} responses, {len(by_taboo)} taboos")


if __name__ == "__main__":
    main()
