-- Menu Scripts de Mail > Changement de signature
-- Demande a l'app Signature IC d'appliquer tout de suite la derniere signature publiee dans le Studio.
set dossier to (POSIX path of (path to application support folder from user domain)) & "SignatureIC/"
set app_ to (POSIX path of (path to applications folder from user domain)) & "Signature IC.app"
do shell script "/usr/bin/touch " & quoted form of (dossier & "demande")
do shell script "/usr/bin/open -a " & quoted form of app_
