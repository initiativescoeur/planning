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

## Mode équipe et mise à jour automatique

- Les signatures de l'équipe (coordonnées comprises) sont dans le dépôt **privé** `initiativescoeur/signatures-equipe`, créé et géré par le studio (onglet Équipe) :
  `equipe.json` (réglages de chacun), `sig/<id>.mailsignature` (fichier prêt pour Mail), `sig/<id>.json` (version), `sig/<id>.html` (aperçu).
- `agent/` : l'app « Signature IC » installée sur chaque Mac (commande donnée par le studio).
  - `installer.sh` : télécharge l'agent, crée l'app (osacompile), le démarrage automatique et ouvre l'autorisation « Accès complet au disque ».
  - `SignatureIC.applescript` : app restée ouverte, vérifie chaque minute ; relance Mail seulement si aucun message n'est en cours de rédaction.
  - `sync.sh` : télécharge la nouvelle signature (clé de lecture), remplace le fichier de la signature Mail et le verrouille.
  - Diagnostic sur un Mac : `zsh ~/Library/Application\ Support/SignatureIC/sync.sh etat`

## iPhone et bannières « vivantes »

- `live/<id>.png` et `live/<id>.html` : la bannière et son lien propres à chaque personne, à adresse fixe.
  Remplacés à chaque publication depuis le studio et chaque matin par le workflow (suivant `live/personnes.json`,
  sans donnée personnelle). Les signatures de l'équipe (Mac et iPhone) les appellent : la bannière change à distance,
  y compris dans les mails déjà envoyés.
- Modèle « iPhone » (sans tableau) : à coller une fois dans Réglages › Apps › Mail › Signature.
- Panneau « En vadrouille » (onglet Équipe) : changer la bannière ou appliquer une variante d'équipe à une personne
  ou à toute l'équipe, depuis le téléphone. Le studio s'installe sur l'écran d'accueil (Partager › Sur l'écran d'accueil).
- `actu/bannieres/_slogan.png` : image affichée sur iPhone quand une personne n'a pas de bannière.

## Menu « Changement de signature » dans Mail (Mac)

L'installateur ajoute deux scripts dans `~/Library/Scripts/Applications/Mail/`, visibles dans le menu des scripts
(à activer une fois : Éditeur de script › Réglages › Général › « Afficher le menu des scripts dans la barre des menus ») :

- **Changement de signature** : crée `SignatureIC/demande` et rouvre l'app « Signature IC », qui applique aussitôt la
  dernière signature publiée. Si un message est en cours, elle demande avant de relancer Mail (qui propose de l'enregistrer).
- **Ouvrir le Studio signature** : ouvre le studio dans le navigateur.

Les scripts ne touchent pas eux-mêmes aux fichiers de Mail : c'est l'app « Signature IC », qui a l'accès complet au disque, qui fait le travail.
