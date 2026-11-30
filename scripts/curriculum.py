#!/usr/bin/env python3
"""
curriculum.py — Outil de travail sur lsf-api/Data/curriculum.json (regroupement des anciens modules
en modules thématiques). Stdlib uniquement, lit les seeds historiques sans les modifier.
Le titre d'un module est son identité en base : renommer un module cible dans curriculum.json en crée
un nouveau (à éditer avec précaution).

Commandes :
  inventory   tableau Markdown des anciens modules (un par ligne) sur la sortie standard
  dedupe      recalcule le seul champ "duplicates" de curriculum.json (règle des 80 %)
  check       contrôle le fichier ; code de sortie 1 et une ligne par problème, sinon "OK" + statistiques

Usage : python3 scripts/curriculum.py inventory > /tmp/inventaire.md
        python3 scripts/curriculum.py dedupe [--file chemin]
        python3 scripts/curriculum.py check [--file chemin]
"""
import argparse
import json
import sys
from collections import Counter, OrderedDict
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "lsf-api" / "Data"
DEFAULT_FILE = DATA / "curriculum.json"

THEMES = [
    ("bases", "Les bases"),
    ("gens", "Les gens et la famille"),
    ("emotions", "Émotions et opinions"),
    ("corps-sante", "Corps et santé"),
    ("nourriture", "Nourriture et cuisine"),
    ("maison", "Maison et objets"),
    ("vetements-achats", "Vêtements et achats"),
    ("ville-voyage", "Ville, transports et voyages"),
    ("nature", "Nature et animaux"),
    ("temps", "Temps et météo"),
    ("ecole-travail", "École et travail"),
    ("loisirs", "Loisirs, sports et arts"),
    ("societe", "Société et institutions"),
    ("sciences-tech", "Sciences et technologie"),
    ("communication", "Communication et culture sourde"),
    ("grammaire", "Mots pour faire des phrases"),
]

MODULES_RANGE = (80, 100)
LESSONS_RANGE = (2, 12)


def _load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def load_origin():
    """
    Anciens modules : titre -> {"level", "lessons": OrderedDict[(titre, type)] -> set de slugs}.
    Une leçon présente dans plusieurs fichiers est dédoublonnée, ses signes sont réunis.
    """
    modules = OrderedDict()

    def add(title, level, lesson_title, lesson_type, slugs):
        m = modules.setdefault(title, {"level": level, "lessons": OrderedDict()})
        m["lessons"].setdefault((lesson_title, lesson_type), set()).update(slugs)

    for m in _load("seed-catalog.json")["modules"]:
        for l in m["lessons"]:
            add(m["title"], m["level"], l["title"], l.get("lessonType") or "signs", l.get("signSlugs") or [])

    for name in ("seed-data.json", "seed-data-extra.json", "seed-data-elix.json"):
        for entry in _load(name):
            mod = entry["module"]
            for l in entry["lessons"]:
                add(mod["title"], mod["level"], l["title"], "signs", [s["slug"] for s in l.get("signs", [])])

    for name in ("seed-phrases.json", "seed-phrases-generated.json"):
        for entry in _load(name):
            mod = entry["module"]
            for l in entry["lessons"]:
                add(mod["title"], mod["level"], l["title"], "phrases", [])

    return modules


def sign_categories():
    return {s["slug"]: s["categorySlug"] for s in _load("seed-catalog.json")["signs"]}


def cmd_inventory(_args):
    origin = load_origin()
    cat_of = sign_categories()
    print("| Module | Niveau | Leçons signes | Leçons phrases | Signes | Catégories | Leçons |")
    print("|---|---|---|---|---|---|---|")
    for title, m in origin.items():
        lessons = m["lessons"]
        n_signs = sum(1 for (_, t) in lessons if t == "signs")
        n_phrases = len(lessons) - n_signs
        slugs = set().union(*lessons.values()) if lessons else set()
        cats = Counter(cat_of[s] for s in slugs if s in cat_of).most_common(3)
        titles = ", ".join(f"{t}" + ("" if ty == "signs" else " (phrases)") for (t, ty) in lessons)
        row = [title, m["level"], n_signs, n_phrases, len(slugs), ", ".join(f"{c} ({n})" for c, n in cats), titles]
        print("| " + " | ".join(str(c).replace("|", "/") for c in row) + " |")


def read_curriculum(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def lessons_by_new_module(cur, origin):
    """
    new_key -> liste ordonnée de dicts {title, type, slugs}, titres après renommage.
    Ordre : index de la source, puis ordre d'origine (ou ordre cité pour une source "lessons").
    Les références inconnues sont ignorées ici : check les signale séparément.
    """
    renames = {(r.get("module"), r.get("lesson"), r.get("type")): r.get("title") for r in cur.get("renames", [])}
    out = {}

    def put(key, module, lesson_title, lesson_type):
        slugs = origin[module]["lessons"].get((lesson_title, lesson_type))
        if slugs is None:
            return
        title = renames.get((module, lesson_title, lesson_type), lesson_title)
        out.setdefault(key, []).append({"title": title, "type": lesson_type, "slugs": slugs})

    for src in cur.get("sources", []):
        module = src.get("module")
        if module not in origin:
            continue
        if "to" in src:
            for (t, ty) in origin[module]["lessons"]:
                put(src["to"], module, t, ty)
        else:
            for l in src.get("lessons", []):
                put(l.get("to"), module, l.get("title"), l.get("type"))
    return out


def is_covered(lesson, kept):
    # Seuil de 80 % en entiers : en flottants, 12/15 tombait sous 0,8 * 15.
    return 5 * len(lesson & kept) >= 4 * len(lesson)


def compute_duplicates(cur, origin):
    """
    Plus grandes leçons d'abord (à égalité, la première des sources) : une leçon est une doublure
    si une leçon déjà gardée contient au moins 80 % de ses signes. Une doublure ne peut donc
    jamais être la leçon gardée d'une autre.
    """
    result = []
    for key, lessons in lessons_by_new_module(cur, origin).items():
        signs = [(i, l) for i, l in enumerate(lessons) if l["type"] == "signs" and l["slugs"]]
        kept = []
        for _, l in sorted(signs, key=lambda x: (-len(x[1]["slugs"]), x[0])):
            cover = next((k for k in kept if is_covered(l["slugs"], k["slugs"])), None)
            if cover is None:
                kept.append(l)
            else:
                result.append({"module": key, "lesson": l["title"], "type": "signs", "keep": cover["title"]})
    return result


def cmd_dedupe(args):
    cur = read_curriculum(args.file)
    cur["duplicates"] = compute_duplicates(cur, load_origin())
    Path(args.file).write_text(json.dumps(cur, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(cur['duplicates'])} doublures écrites dans {args.file}")


def _dup_key(d):
    return (d.get("module"), d.get("lesson"), d.get("type"), d.get("keep"))


def cmd_check(args):
    cur = read_curriculum(args.file)
    origin = load_origin()
    errors = []
    themes = cur.get("themes", [])
    modules = cur.get("modules", [])
    sources = cur.get("sources", [])
    keys = [m.get("key") for m in modules]

    if [(t.get("slug"), t.get("label")) for t in themes] != THEMES:
        errors.append("thèmes : la liste ne correspond pas aux 16 thèmes attendus (slug, libellé, ordre)")
    for k, n in Counter(keys).items():
        if n > 1:
            errors.append(f"module : clé en double « {k} »")
    for t, n in Counter(m.get("title") for m in modules).items():
        if n > 1:
            errors.append(f"module : titre en double « {t} »")
    slugs = {s for s, _ in THEMES}
    for m in modules:
        k = m.get("key")
        if m.get("theme") not in slugs:
            errors.append(f"module {k} : thème inconnu « {m.get('theme')} »")
        if m.get("level") not in (1, 2, 3):
            errors.append(f"module {k} : niveau hors 1-3 ({m.get('level')})")
        if str(m.get("title", "")).startswith(("Vocabulaire", "Phrases")):
            errors.append(f"module {k} : le titre commence par « Vocabulaire » ou « Phrases »")
        if m.get("sizeException") and not str(m.get("note") or "").strip():
            errors.append(f"module {k} : sizeException sans note")
    if not MODULES_RANGE[0] <= len(modules) <= MODULES_RANGE[1]:
        errors.append(f"{len(modules)} modules (attendu {MODULES_RANGE[0]}-{MODULES_RANGE[1]})")

    keyset = set(keys)
    seen = Counter(s.get("module") for s in sources)
    target_titles = {m.get("title") for m in modules}
    for title in origin:
        # Un catalogue réexporté contient les modules cibles : ils sont couverts sans être sources.
        if seen[title] == 0 and title not in target_titles:
            errors.append(f"ancien module absent des sources : « {title} »")
    for title, n in seen.items():
        if n > 1:
            errors.append(f"ancien module dans {n} sources : « {title} »")
        if title not in origin:
            errors.append(f"source : ancien module inconnu « {title} »")

    for src in sources:
        module = src.get("module")
        if "to" in src:
            if src["to"] not in keyset:
                errors.append(f"source « {module} » : to inconnu « {src['to']} »")
            continue
        if module not in origin:
            continue
        cited = Counter((l.get("title"), l.get("type")) for l in src.get("lessons", []))
        for l in src.get("lessons", []):
            if l.get("to") not in keyset:
                errors.append(f"source « {module} » leçon « {l.get('title')} » : to inconnu « {l.get('to')} »")
        for lt in origin[module]["lessons"]:
            if cited[lt] == 0:
                errors.append(f"source « {module} » : leçon oubliée « {lt[0]} » ({lt[1]})")
        for lt, n in cited.items():
            if lt not in origin[module]["lessons"]:
                errors.append(f"source « {module} » : leçon inconnue « {lt[0]} » ({lt[1]})")
            elif n > 1:
                errors.append(f"source « {module} » : leçon citée {n} fois « {lt[0]} » ({lt[1]})")

    for r in cur.get("renames", []):
        if (r.get("lesson"), r.get("type")) not in origin.get(r.get("module"), {"lessons": {}})["lessons"]:
            errors.append(f"renommage : leçon d'origine inconnue « {r.get('module')} » / « {r.get('lesson')} »")

    by_module = lessons_by_new_module(cur, origin)
    expected = compute_duplicates(cur, origin)
    dups = cur.get("duplicates", [])
    for d in dups:
        if d.get("module") not in keyset:
            errors.append(f"doublure : module inconnu « {d.get('module')} »")
    if sorted(map(_dup_key, dups), key=str) != sorted(map(_dup_key, expected), key=str):
        errors.append(f"duplicates différent du calcul de dedupe ({len(dups)} présentes, {len(expected)} attendues) : lancer dedupe")

    dup_count = Counter(d.get("module") for d in expected)
    published = {}
    for m in modules:
        k = m.get("key")
        lessons = by_module.get(k, [])
        for t, n in Counter(l["title"] for l in lessons).items():
            if n > 1:
                errors.append(f"module {k} : titre de leçon en double « {t} »")
        published[k] = len(lessons) - dup_count[k]
        if not LESSONS_RANGE[0] <= published[k] <= LESSONS_RANGE[1] and not m.get("sizeException"):
            errors.append(f"module {k} : {published[k]} leçons publiées (attendu {LESSONS_RANGE[0]}-{LESSONS_RANGE[1]}) sans sizeException")

    if errors:
        print("\n".join(errors))
        sys.exit(1)

    print("OK")
    print(f"{len(modules)} modules, {sum(published.values())} leçons publiées, {len(expected)} doublures")
    for slug, label in THEMES:
        in_theme = [m for m in modules if m["theme"] == slug]
        levels = Counter(m["level"] for m in in_theme)
        print(f"  {slug} ({label}) : {len(in_theme)} modules ; " + ", ".join(f"niveau {n} : {levels[n]}" for n in (1, 2, 3)))


def main():
    shared = argparse.ArgumentParser(add_help=False)
    shared.add_argument("--file", default=str(DEFAULT_FILE), help="curriculum.json à lire (défaut : lsf-api/Data)")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("inventory").set_defaults(run=cmd_inventory)
    sub.add_parser("dedupe", parents=[shared]).set_defaults(run=cmd_dedupe)
    sub.add_parser("check", parents=[shared]).set_defaults(run=cmd_check)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
