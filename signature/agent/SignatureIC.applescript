-- Signature IC : keeps the Mail signature in sync with the Initiatives-Coeur signature studio.
-- Stay-open applet: checks every minute for a new signature, then relaunches Mail
-- only when no message is being written. Messages shown to the user come from sync.sh.
-- "Changement de signature" in Mail's Scripts menu writes the file "demande" and reopens
-- this applet: the new signature is then applied at once, asking first if a message is open.

property derniereAlerte : missing value
property derniereErreur : ""

on run
	traiter()
end run

on reopen
	traiter()
end reopen

on idle
	traiter()
	return 60
end idle

on dossierIC()
	return (POSIX path of (path to application support folder from user domain)) & "SignatureIC/"
end dossierIC

on cheminSync()
	return "/bin/zsh " & quoted form of (dossierIC() & "sync.sh")
end cheminSync

on texteSync(code)
	try
		return do shell script cheminSync() & " message " & quoted form of code
	on error
		return code
	end try
end texteSync

on titreSync()
	try
		return do shell script cheminSync() & " titre"
	on error
		return "Signature"
	end try
end titreSync

on demandeEnAttente()
	set f to quoted form of (dossierIC() & "demande")
	try
		do shell script "/bin/test -e " & f & " && /bin/rm -f " & f
		return true
	on error
		return false
	end try
end demandeEnAttente

on traiter()
	if demandeEnAttente() then
		forcer()
	else
		verifier()
	end if
end traiter

-- Automatic check (every minute): never disturbs a message being written.
on verifier()
	set sync to cheminSync()
	try
		set r to do shell script sync & " check"
	on error
		return
	end try
	if r starts with "erreur:" then
		alerter(r)
		return
	end if
	if r is not "pret" then return

	set mailOuvert to (application "Mail" is running)
	if mailOuvert then
		if brouillonsOuverts() > 0 then return
		if not quitterMail(30) then return
	end if
	installer(mailOuvert, false)
end verifier

-- Asked from Mail's Scripts menu: apply now, and say what happened.
on forcer()
	set sync to cheminSync()
	try
		set r to do shell script sync & " check"
	on error
		set r to "erreur:reseau"
	end try
	if r is "rien" then
		dire(texteSync("a-jour"))
		return
	end if
	if r starts with "erreur:" then
		dire(texteSync(r))
		return
	end if
	if r is not "pret" then return

	set mailOuvert to (application "Mail" is running)
	if mailOuvert then
		if brouillonsOuverts() > 0 then
			activate
			try
				set rep to display dialog texteSync("brouillons") buttons {"Plus tard", "Relancer Mail"} default button 2 with title titreSync()
			on error
				return
			end try
			if button returned of rep is "Plus tard" then return
		end if
		if not quitterMail(300) then
			dire(texteSync("erreur:mail-ouvert"))
			return
		end if
	end if
	installer(mailOuvert, true)
end forcer

on brouillonsOuverts()
	try
		with timeout of 20 seconds
			tell application "Mail" to return count of outgoing messages
		end timeout
	on error
		return 1
	end try
end brouillonsOuverts

on quitterMail(delaiMax)
	try
		with timeout of delaiMax seconds
			tell application "Mail" to quit
		end timeout
	end try
	repeat 40 times
		if application "Mail" is not running then return true
		delay 0.5
	end repeat
	return (application "Mail" is not running)
end quitterMail

on installer(relancer, auPremierPlan)
	try
		set r2 to do shell script cheminSync() & " install"
	on error
		set r2 to "erreur:installation"
	end try
	if relancer then
		try
			if auPremierPlan then
				do shell script "/usr/bin/open -a Mail"
			else
				do shell script "/usr/bin/open -g -a Mail"
			end if
		end try
	end if
	if r2 is "ok" then
		notifier("ok")
	else if auPremierPlan then
		dire(texteSync(r2))
	else
		alerter(r2)
	end if
end installer

on dire(texte)
	try
		activate
		display dialog texte buttons {"OK"} default button 1 with title titreSync() giving up after 20
	end try
end dire

on alerter(r)
	if r is "erreur:reseau" then return
	set maintenant to current date
	if r is derniereErreur and derniereAlerte is not missing value then
		if (maintenant - derniereAlerte) < 3600 then return
	end if
	set derniereErreur to r
	set derniereAlerte to maintenant
	notifier(r)
end alerter

on notifier(code)
	try
		display notification texteSync(code) with title titreSync()
	end try
end notifier
