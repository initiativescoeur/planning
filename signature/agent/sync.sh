#!/bin/zsh
# Signature IC — synchronisation de la signature Mail avec le Studio signature Initiatives-Cœur.
# Appelé par l'app « Signature IC » (qui a l'accès complet au disque) :
#   sync.sh check    → « rien », « pret » (nouvelle signature téléchargée) ou « erreur:… »
#   sync.sh install  → installe la signature téléchargée (Mail doit être fermé) → « ok » ou « erreur:… »
#   sync.sh etat     → diagnostic lisible
#   sync.sh message <code> / titre → textes affichés par l'app

D="$HOME/Library/Application Support/SignatureIC"
[[ -r "$D/config" ]] || { echo "erreur:config"; exit 0; }
source "$D/config"
DEPOT="${DEPOT:-initiativescoeur/signatures-equipe}"
NOM="${NOM:-Signature IC}"
API="${API_SIG:-https://api.github.com/repos/$DEPOT/contents/sig}"
PB="${PB:-/usr/libexec/PlistBuddy}"

typeset -a DIRS
DIRS=( "$HOME/Library/Mobile Documents/com~apple~mail/Data"/V*/MailData/Signatures(N/)
       "$HOME/Library/Mail"/V*/MailData/Signatures(N/) )

acces_ok() {
  [[ -d "$HOME/Library/Mail" ]] || return 0
  ls "$HOME/Library/Mail" >/dev/null 2>&1
}

uuid_par_nom() { # $1 = dossier Signatures
  local f="$1/AllSignatures.plist" i=0 n
  [[ -r "$f" ]] || return 1
  while n=$("$PB" -c "Print :$i:SignatureName" "$f" 2>/dev/null); do
    if [[ "$n" == "$NOM" ]]; then
      "$PB" -c "Print :$i:SignatureUniqueId" "$f" 2>/dev/null && return 0
    fi
    i=$((i + 1))
  done
  return 1
}

cibles() { # fichiers .mailsignature à remplacer (dossier local et, s'il existe, dossier iCloud de Mail)
  local d u trouve=1
  for d in "${DIRS[@]}"; do
    [[ -r "$d/AllSignatures.plist" ]] || continue
    if [[ -n "${UUID:-}" && -e "$d/$UUID.mailsignature" ]]; then print -r -- "$d/$UUID.mailsignature"; trouve=0; continue; fi
    if u=$(uuid_par_nom "$d"); then print -r -- "$d/$u.mailsignature"; trouve=0; fi
  done
  return $trouve
}

telecharger() { # $1 = nom de fichier dans sig/, $2 = destination
  curl -fsS --max-time 30 -H "Authorization: Bearer $CLE" -H "Accept: application/vnd.github.raw" \
    -H "X-GitHub-Api-Version: 2022-11-28" "$API/$1" -o "$2"
}

case "${1:-check}" in
  check)
    acces_ok || { echo "erreur:acces"; exit 0; }
    liste=$(cibles) || { echo "erreur:signature"; exit 0; }
    manque=0; while IFS= read -r f; do [[ -e "$f" ]] || manque=1; done <<< "$liste"
    telecharger "$PERSONNE.json" "$D/version.json" 2>/dev/null || { echo "erreur:reseau"; exit 0; }
    v=$(sed -n 's/.*"version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$D/version.json" | head -1)
    [[ -n "$v" ]] || { echo "erreur:version"; exit 0; }
    if [[ "$v" == "$(cat "$D/installee" 2>/dev/null)" && $manque -eq 0 ]]; then echo "rien"; exit 0; fi
    telecharger "$PERSONNE.mailsignature" "$D/attente.mailsignature" 2>/dev/null || { echo "erreur:reseau"; exit 0; }
    grep -q "Content-Type: text/html" "$D/attente.mailsignature" || { echo "erreur:contenu"; exit 0; }
    print -r -- "$v" > "$D/attente.version"
    echo "pret"
    ;;
  install)
    acces_ok || { echo "erreur:acces"; exit 0; }
    liste=$(cibles) || { echo "erreur:signature"; exit 0; }
    [[ -s "$D/attente.mailsignature" && -s "$D/attente.version" ]] || { echo "erreur:attente"; exit 0; }
    n=0
    while IFS= read -r f; do
      if [[ -e "$f" ]]; then
        chflags nouchg "$f" 2>/dev/null
        [[ -e "$D/origine-$n.mailsignature" ]] || cp -p "$f" "$D/origine-$n.mailsignature" 2>/dev/null
      fi
      cp "$D/attente.mailsignature" "$f" || { echo "erreur:ecriture"; exit 0; }
      chflags uchg "$f" 2>/dev/null   # verrouillé : Mail ne peut plus la réécrire
      n=$((n + 1))
    done <<< "$liste"
    mv -f "$D/attente.version" "$D/installee"
    rm -f "$D/attente.mailsignature"
    print -r -- "$(date '+%d/%m/%Y %H:%M') $(cat "$D/installee")" >> "$D/historique.txt"
    echo "ok"
    ;;
  titre)
    echo "Signature Initiatives-Cœur"
    ;;
  message)
    case "${2:-}" in
      ok) echo "Ta signature mail vient d'être mise à jour." ;;
      erreur:acces) echo "Autorise « Signature IC » dans Réglages Système › Confidentialité et sécurité › Accès complet au disque." ;;
      erreur:signature) echo "Dans Mail › Réglages › Signatures, crée une signature nommée « $NOM » et choisis-la pour ton compte." ;;
      a-jour) echo "Ta signature est déjà la dernière publiée dans le Studio. Si tu viens de la modifier, clique d'abord sur Publier dans le Studio, puis réessaie dans quelques secondes." ;;
      brouillons) echo "Un message est en cours de rédaction. Pour prendre la nouvelle signature, Mail doit redémarrer : il te proposera d'enregistrer ce message dans Brouillons." ;;
      erreur:mail-ouvert) echo "Mail ne s'est pas fermé. La nouvelle signature s'appliquera toute seule dès que Mail aura redémarré." ;;
      erreur:reseau) echo "GitHub ne répond pas pour le moment (connexion Internet ?). Réessaie dans un instant." ;;
      *) echo "La mise à jour automatique de la signature rencontre un problème (${2:-inconnu})." ;;
    esac
    ;;
  etat)
    echo "Personne : $PERSONNE · signature Mail : « $NOM » · dépôt : $DEPOT"
    acces_ok && echo "Accès au dossier Mail : oui" || echo "Accès au dossier Mail : NON (Accès complet au disque à autoriser)"
    if liste=$(cibles); then echo "Fichier(s) :"; print -r -- "$liste"; else echo "Signature « $NOM » introuvable dans Mail"; fi
    echo "Version installée : $(cat "$D/installee" 2>/dev/null || echo aucune)"
    tail -3 "$D/historique.txt" 2>/dev/null
    ;;
esac
exit 0
