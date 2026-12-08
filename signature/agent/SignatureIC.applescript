-- Signature IC : keeps the Mail signature in sync with the Initiatives-Coeur signature studio.
-- Stay-open applet: checks every minute for a new signature, then relaunches Mail
-- only when no message is being written. Messages shown to the user come from sync.sh.

property derniereAlerte : missing value
property derniereErreur : ""

on run
	verifier()
end run

on idle
	verifier()
	return 60
end idle

on cheminSync()
	set dossier to (POSIX path of (path to application support folder from user domain)) & "SignatureIC/"
	return "/bin/zsh " & quoted form of (dossier & "sync.sh")
end cheminSync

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
		try
			with timeout of 20 seconds
				tell application "Mail" to set n to count of outgoing messages
			end timeout
		on error
			set n to 1
		end try
		if n > 0 then return
		try
			with timeout of 30 seconds
				tell application "Mail" to quit
			end timeout
		on error
			return
		end try
		repeat 40 times
			if application "Mail" is not running then exit repeat
			delay 0.5
		end repeat
		if application "Mail" is running then return
	end if

	try
		set r2 to do shell script sync & " install"
	on error
		set r2 to "erreur:installation"
	end try
	if mailOuvert then
		try
			do shell script "/usr/bin/open -g -a Mail"
		end try
	end if
	if r2 is "ok" then
		notifier("ok")
	else
		alerter(r2)
	end if
end verifier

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
		set sync to cheminSync()
		set texte to do shell script sync & " message " & quoted form of code
		set titre to do shell script sync & " titre"
		display notification texte with title titre
	end try
end notifier
