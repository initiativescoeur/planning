#!/bin/zsh
# Installe « Signature IC » sur un Mac : la signature Mail se met à jour toute seule
# quand on la modifie dans le Studio signature Initiatives-Cœur.
#
# Commande fournie par le Studio (onglet Équipe) :
#   curl -fsSL https://initiativescoeur.github.io/planning/signature/agent/installer.sh | zsh -s -- \
#     --personne jean-michel --signature "Initiatives-Cœur" --cle github_pat_…

PERSONNE=""; NOM="Signature IC"; CLE=""; DEPOT="initiativescoeur/signatures-equipe"
while (( $# )); do
  case "$1" in
    --personne) PERSONNE="$2"; shift 2 ;;
    --signature) NOM="$2"; shift 2 ;;
    --cle) CLE="$2"; shift 2 ;;
    --depot) DEPOT="$2"; shift 2 ;;
    *) shift ;;
  esac
done
if [[ -z "$PERSONNE" || -z "$CLE" ]]; then
  echo "Il manque --personne ou --cle : recopie la commande complète depuis le Studio signature."; exit 1
fi

BASE="https://initiativescoeur.github.io/planning/signature/agent"
D="$HOME/Library/Application Support/SignatureIC"
APP="$HOME/Applications/Signature IC.app"
PL="$HOME/Library/LaunchAgents/fr.initiativescoeur.signature.plist"

echo ""
echo "  Signature Initiatives-Cœur · installation de la mise à jour automatique"
echo "  Personne : $PERSONNE · signature Mail : « $NOM »"
echo ""

echo "1/6  Téléchargement…"
mkdir -p "$D" "$HOME/Applications" "$HOME/Library/LaunchAgents"
curl -fsSL "$BASE/sync.sh?v=$RANDOM" -o "$D/sync.sh" && curl -fsSL "$BASE/SignatureIC.applescript?v=$RANDOM" -o "$D/SignatureIC.applescript" \
  && curl -fsSL "$BASE/menu-changement.applescript?v=$RANDOM" -o "$D/menu-changement.applescript" \
  && curl -fsSL "$BASE/menu-studio.applescript?v=$RANDOM" -o "$D/menu-studio.applescript" \
  || { echo "     Échec du téléchargement : vérifie la connexion Internet et relance la commande."; exit 1; }
chmod 700 "$D/sync.sh"
( umask 077
  {
    print -r -- "PERSONNE=${(q)PERSONNE}"
    print -r -- "NOM=${(q)NOM}"
    print -r -- "CLE=${(q)CLE}"
    print -r -- "DEPOT=${(q)DEPOT}"
  } > "$D/config" )
rm -f "$D/installee"

echo "2/6  Création de l'app « Signature IC »…"
osascript -e 'tell application "Signature IC" to quit' >/dev/null 2>&1
pkill -f "Signature IC.app" >/dev/null 2>&1
rm -rf "$APP"
osacompile -s -o "$APP" "$D/SignatureIC.applescript" || { echo "     Échec de la création de l'app."; exit 1; }
# Pas d'icône dans le Dock (l'app tourne discrètement en arrière-plan)
if plutil -replace LSUIElement -bool true "$APP/Contents/Info.plist" 2>/dev/null; then
  codesign --force --deep --sign - "$APP" >/dev/null 2>&1 || {
    rm -rf "$APP"; osacompile -s -o "$APP" "$D/SignatureIC.applescript"; }
fi

echo "     Menu « Changement de signature » dans Mail…"
M="$HOME/Library/Scripts/Applications/Mail"
mkdir -p "$M"
osacompile -o "$M/Changement de signature.scpt" "$D/menu-changement.applescript" >/dev/null 2>&1
osacompile -o "$M/Ouvrir le Studio signature.scpt" "$D/menu-studio.applescript" >/dev/null 2>&1

echo "3/6  Démarrage automatique à l'ouverture de session…"
cat > "$PL" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>fr.initiativescoeur.signature</string>
  <key>ProgramArguments</key>
  <array><string>/usr/bin/open</string><string>-g</string><string>-a</string><string>$APP</string></array>
  <key>RunAtLoad</key><true/>
</dict>
</plist>
PLIST
launchctl bootout "gui/$(id -u)" "$PL" >/dev/null 2>&1
launchctl bootstrap "gui/$(id -u)" "$PL" >/dev/null 2>&1 || launchctl load "$PL" >/dev/null 2>&1

echo "4/6  Autorisation d'accès à la signature Mail…"
open "x-apple.systempreferences:com.apple.settings.PrivacySecurity.extension?Privacy_AllFiles" >/dev/null 2>&1 \
  || open "x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles" >/dev/null 2>&1
sleep 1
open -R "$APP"
echo ""
echo "     ► Dans Réglages Système, « Accès complet au disque » vient de s'ouvrir."
echo "       Glisse « Signature IC » (la fenêtre du Finder qui vient de s'ouvrir) dans la liste,"
echo "       ou clique sur +, puis active l'interrupteur. Mot de passe du Mac si demandé."
echo ""
read -r "?     Appuie sur Entrée quand c'est fait… " < /dev/tty

echo "5/6  Menu des scripts…"
open -b com.apple.ScriptEditor2 >/dev/null 2>&1
echo ""
echo "     ► « Éditeur de script » vient de s'ouvrir (ferme la fenêtre d'ouverture de fichier si elle apparaît)."
echo "       Menu Éditeur de script › Réglages › Général : coche « Afficher le menu des scripts dans la barre des menus »,"
echo "       puis quitte Éditeur de script. Une seule fois par Mac."
echo ""
read -r "?     Appuie sur Entrée quand c'est fait… " < /dev/tty

echo "6/6  Lancement…"
osascript -e 'tell application "Signature IC" to quit' >/dev/null 2>&1
sleep 1
open -g -a "$APP"
sleep 3
echo ""
/bin/zsh "$D/sync.sh" etat | sed 's/^/     /'
echo ""
echo "  C'est installé. Si Mail demande « Signature IC souhaite contrôler Mail », réponds OK."
echo "  Ensuite, chaque modification publiée dans le Studio arrive dans Mail en une minute environ"
echo "  (Mail se relance tout seul, seulement quand aucun message n'est en cours de rédaction)."
echo "  Pour l'appliquer tout de suite : dans Mail, menu des scripts (icône en forme de parchemin,"
echo "  en haut à droite de l'écran) › Changement de signature."
echo ""
