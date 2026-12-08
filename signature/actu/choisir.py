#!/usr/bin/env python3
"""Choisit l'actualité du jour pour la signature mail Initiatives-Cœur.

Lit actu/campagnes.json, retient la campagne active du jour (une campagne
« forcee » passe avant tout ; sinon la campagne datée en cours la plus
prioritaire ; sinon la campagne par défaut), puis :
  - copie sa bannière dans actu/banniere.png (l'image appelée par les signatures),
  - écrit actu/actuelle.json,
  - écrit actu/index.html (le lien des signatures, qui renvoie vers la bonne page).
"""
import json, shutil, datetime, html
from pathlib import Path
try:
    from zoneinfo import ZoneInfo
    TODAY = datetime.datetime.now(ZoneInfo("Europe/Paris")).date().isoformat()
except Exception:
    TODAY = datetime.date.today().isoformat()

ACTU = Path(__file__).resolve().parent
data = json.loads((ACTU / "campagnes.json").read_text(encoding="utf-8"))
camps = data["campagnes"]

def en_cours(c):
    return c.get("active") and (not c.get("debut") or c["debut"] <= TODAY) and (not c.get("fin") or TODAY <= c["fin"])

def choisir():
    forcees = [c for c in camps if c.get("forcee") and en_cours(c)]
    if forcees:
        return max(forcees, key=lambda c: c.get("priorite", 0))
    datees = [c for c in camps if en_cours(c) and (c.get("debut") or c.get("fin"))]
    if datees:
        return max(datees, key=lambda c: c.get("priorite", 0))
    return next((c for c in camps if c["id"] == data.get("defaut")), camps[0])

c = choisir()
src = ACTU / "bannieres" / f"{c['id']}.png"
if src.exists():
    shutil.copyfile(src, ACTU / "banniere.png")
(ACTU / "actuelle.json").write_text(json.dumps({"id": c["id"], "titre": c["titre"], "lien": c["lien"], "date": TODAY}, ensure_ascii=False, indent=2), encoding="utf-8")
lien = html.escape(c["lien"], quote=True)
(ACTU / "index.html").write_text(f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={lien}">
<title>Initiatives-Cœur : l'actualité</title>
<script>
/* Recalcule l'actualité du jour au cas où la mise à jour automatique aurait du retard. */
fetch('campagnes.json', {{cache: 'no-store'}}).then(r => r.json()).then(d => {{
  const t = new Date().toLocaleDateString('sv-SE', {{timeZone: 'Europe/Paris'}});
  const ok = c => c.active && (!c.debut || c.debut <= t) && (!c.fin || t <= c.fin);
  const best = a => a.sort((x, y) => (y.priorite || 0) - (x.priorite || 0))[0];
  const c = best(d.campagnes.filter(c => c.forcee && ok(c))) || best(d.campagnes.filter(c => ok(c) && (c.debut || c.fin)))
    || d.campagnes.find(c => c.id === d.defaut);
  if (c) location.replace(c.lien);
}}).catch(() => location.replace('{lien}'));
</script></head>
<body style="font-family:Helvetica,Arial,sans-serif"><p><a href="{lien}">{html.escape(c['titre'])}</a></p></body></html>
""", encoding="utf-8")
# Bannières « vivantes » de chaque personne (live/<id>.png et live/<id>.html), utilisées par les signatures
# de l'équipe (Mac et iPhone) : elles suivent l'actualité du jour ou l'actualité choisie pour la personne.
LIVE = ACTU.parent / "live"
pf = LIVE / "personnes.json"
if pf.exists():
    personnes = json.loads(pf.read_text(encoding="utf-8"))
    for pid, cfg in personnes.items():
        mode = (cfg or {}).get("mode")
        cid = c["id"] if mode == "auto" else (cfg.get("campagne") if mode == "fixe" else None)
        camp = next((x for x in camps if x["id"] == cid), None)
        src = ACTU / "bannieres" / (f"{cid}.png" if camp else "_slogan.png")
        if src.exists():
            shutil.copyfile(src, LIVE / f"{pid}.png")
        lien_p = html.escape(camp["lien"] if camp else "https://www.initiatives-coeur.fr", quote=True)
        (LIVE / f"{pid}.html").write_text(
            f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex">'
            f'<meta http-equiv="refresh" content="0; url={lien_p}"><title>Initiatives-Cœur</title></head>'
            f'<body><p><a href="{lien_p}">Initiatives-Cœur</a></p></body></html>\n', encoding="utf-8")

print("Actualité du", TODAY, ":", c["id"])
