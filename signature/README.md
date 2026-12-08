# Signature mail Initiatives-Cœur

**Studio** : https://initiativescoeur.github.io/planning/signature/ — choisir un modèle, modifier le contenu, copier la signature.

- `img/` : logo et pictos appelés par les signatures (ne pas renommer ni supprimer : des mails déjà envoyés les utilisent).
  - `img/logo-initiatives-coeur.png`, `img/facebook.png`… : signature installée le 8 décembre 2026.
  - `img/r/` pictos des réseaux (rouge, noir, gris), `img/c/` pictos des coordonnées.
- `actu/` : l'actualité des signatures.
  - `campagnes.json` : le calendrier (titre, lien, dates, priorité, active, forcée).
  - `bannieres/<id>.png` : la bannière de chaque actualité (920 × 184 px, affichée en 460 × 92).
  - `banniere.png` et `index.html` : l'image et le lien appelés par les signatures en mode automatique.
  - `choisir.py` : choisit l'actualité du jour (lancé chaque matin par `.github/workflows/signature-actu.yml`).
- `photos/` : photos de profil mises en ligne depuis le studio.

Aucune donnée personnelle (téléphone, e-mail) n'est stockée ici : le profil reste dans le navigateur, ou dans le lien personnel `#p=…`.
