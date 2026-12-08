/* Studio signature Initiatives-Cœur — mode équipe.
   Les signatures de l'équipe sont rangées dans un dépôt GitHub privé (coordonnées non publiques).
   Chaque publication y dépose, pour chaque personne :
     sig/<id>.mailsignature  le fichier prêt pour Mail sur Mac
     sig/<id>.json           sa version (l'app « Signature IC » de chaque Mac la surveille)
   et equipe.json qui garde les réglages de chacun. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const S = window.STUDIO;
  const DEPOT = 'initiativescoeur/signatures-equipe';
  const LS_COURANT = 'sigstudio:personne', LS_CLEMAC = 'sigstudio:cleMac', LS_BROUILLONS = 'sigstudio:brouillons';
  const brouillons = (() => { try { return JSON.parse(localStorage.getItem(LS_BROUILLONS) || '{}'); } catch (e) { return {}; } })();
  const garderBrouillons = () => { try { localStorage.setItem(LS_BROUILLONS, JSON.stringify(brouillons)); } catch (e) { } };
  const INSTALLEUR = 'https://initiativescoeur.github.io/planning/signature/agent/installer.sh';

  let equipe = null;          // contenu de equipe.json
  let courant = null;         // id de la personne affichée
  const modifie = new Set();  // personnes modifiées mais pas encore publiées
  let chargement = false;

  /* ---------- GitHub ---------- */
  async function api(url, opts) {
    opts = opts || {};
    return fetch(url.startsWith('http') ? url : 'https://api.github.com/' + url, Object.assign({}, opts, {
      cache: 'no-store',
      headers: Object.assign({ Authorization: 'Bearer ' + S.jeton, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {})
    }));
  }
  const PUB = 'initiativescoeur/planning';
  const chemin = p => p.split('/').map(encodeURIComponent).join('/');
  async function lireR(depot, p) {
    const r = await api('repos/' + depot + '/contents/' + chemin(p) + '?ref=main&t=' + Date.now());
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('GitHub ' + r.status);
    return r.json();
  }
  async function ecrireR(depot, p, b64, message, siDifferent) {
    const ex = await lireR(depot, p);
    if (siDifferent && ex && (ex.content || '').replace(/\s/g, '') === b64) return null;
    const body = { message, content: b64, branch: 'main' };
    if (ex) body.sha = ex.sha;
    const r = await api('repos/' + depot + '/contents/' + chemin(p), { method: 'PUT', body: JSON.stringify(body) });
    if (!r.ok) { const t = await r.text(); throw new Error('GitHub ' + r.status + ' ' + t.slice(0, 160)); }
    return r.json();
  }
  const lire = p => lireR(DEPOT, p);
  const ecrire = (p, b64, m) => ecrireR(DEPOT, p, b64, m);

  /* ---------- fichier .mailsignature ---------- */
  function quotedPrintable(str) {
    const o = new TextEncoder().encode(str);
    let out = '', ligne = '';
    for (let i = 0; i < o.length; i++) {
      const b = o[i];
      const simple = (b >= 33 && b <= 126 && b !== 61) || (b === 32 && i < o.length - 1);
      const t = simple ? String.fromCharCode(b) : '=' + b.toString(16).toUpperCase().padStart(2, '0');
      if (ligne.length + t.length > 75) { out += ligne + '=\n'; ligne = ''; }
      ligne += t;
    }
    return out + ligne;
  }
  function fichierMail(html) {
    const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(16)).toUpperCase();
    const corps = '<body dir="auto" style="word-wrap: break-word; -webkit-nbsp-mode: space; line-break: after-white-space;">' + html + '</body>';
    return 'Content-Transfer-Encoding: quoted-printable\nContent-Type: text/html;\n\tcharset=utf-8\nMessage-Id: <' + id + '>\nMime-Version: 1.0 (Mac OS X Mail 16.0 \\(3864.500.181\\))\n\n' + quotedPrintable(corps) + '\n';
  }
  async function empreinte(txt) {
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
  }

  /* ---------- outils ---------- */
  const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const personne = id => equipe && equipe.personnes.find(p => p.id === id);
  const esc = s => SIG.esc(s);
  const quand = iso => iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

  /* ---------- chargement ---------- */
  async function demarrer() {
    if (!S.jeton || chargement) return;
    chargement = true;
    afficherBloc('attente');
    try {
      const r = await api('repos/' + DEPOT);
      const portees = r.headers.get('x-oauth-scopes');
      if (r.status === 404) {
        if (portees !== null && !/(^|,\s*)repo(,|$)/.test(portees)) { afficherBloc('portee'); return; }
        afficherBloc('creer'); return;
      }
      if (!r.ok) throw new Error('GitHub ' + r.status);
      const f = await lire('equipe.json');
      equipe = f ? JSON.parse(S.utf8b64(f.content)) : { personnes: [] };
      if (!equipe.personnes.length) { afficherBloc('vide'); return; }
      equipe.personnes.forEach(p => { if (brouillons[p.id]) { p.etat = brouillons[p.id]; modifie.add(p.id); } });
      let id = null; try { id = localStorage.getItem(LS_COURANT); } catch (e) { }
      selectionner(personne(id) ? id : equipe.personnes[0].id);
      afficherBloc('liste');
      if (window.innerWidth < 900) { const t = document.querySelector('.onglets button[data-t="equipe"]'); if (t) t.click(); }
    } catch (e) {
      afficherBloc('erreur', e.message);
    } finally { chargement = false; }
  }

  function afficherBloc(quoi, msg) {
    ['eqConnexion', 'eqAttente', 'eqPortee', 'eqCreer', 'eqVide', 'eqListe', 'eqErreur'].forEach(id => { const el = $('#' + id); if (el) el.style.display = 'none'; });
    const map = { connexion: 'eqConnexion', attente: 'eqAttente', portee: 'eqPortee', creer: 'eqCreer', vide: 'eqVide', liste: 'eqListe', erreur: 'eqErreur' };
    $('#' + map[quoi]).style.display = 'block';
    if (quoi === 'erreur') $('#eqErreur').querySelector('span').textContent = msg || '';
    $('#personneBloc').style.display = quoi === 'liste' ? 'flex' : 'none';
    ['variantes', 'nomVariante', 'enregistrer', 'supprimer', 'lienPerso'].forEach(id => { const el = $('#' + id); if (el) el.style.display = quoi === 'liste' ? 'none' : ''; });
    majBarre();
  }

  /* ---------- sélection d'une personne ---------- */
  function selectionner(id) {
    const p = personne(id); if (!p) return;
    courant = id;
    try { localStorage.setItem(LS_COURANT, id); } catch (e) { }
    S.charger(p.etat);
    listePersonnes(); majBarre();
  }
  function listePersonnes() {
    const sel = $('#personne'); sel.innerHTML = '';
    equipe.personnes.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = (p.etat && p.etat.profil && p.etat.profil.nom) || p.id; sel.appendChild(o); });
    const plus = document.createElement('option'); plus.value = '+'; plus.textContent = '+ Ajouter une personne…'; sel.appendChild(plus);
    sel.value = courant || '';
    const box = $('#eqPersonnes'); box.innerHTML = '';
    equipe.personnes.forEach(p => {
      const nom = (p.etat && p.etat.profil && p.etat.profil.nom) || p.id;
      const etatPub = modifie.has(p.id) ? ['avenir', 'Modifiée, à publier'] : p.version ? ['live', 'Publiée ' + quand(p.publie)] : ['brouillon', 'Jamais publiée'];
      const d = document.createElement('div'); d.className = 'camp';
      d.innerHTML = `<div><div class="t">${esc(nom)}${p.id === courant ? ' <span class="badge">affichée</span>' : ''}</div><div class="d">${esc((p.etat && p.etat.profil && p.etat.profil.email) || '')}</div></div>` +
        `<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><span class="badge ${etatPub[0]}">${etatPub[1]}</span>` +
        `<span style="display:flex;gap:6px">${p.id === courant ? '' : `<button class="btn petit" data-voir="${p.id}">Afficher</button>`}<button class="btn petit" data-mac="${p.id}">Installer sur son Mac</button></span></div>`;
      box.appendChild(d);
    });
    box.querySelectorAll('[data-voir]').forEach(b => b.addEventListener('click', () => selectionner(b.dataset.voir)));
    box.querySelectorAll('[data-mac]').forEach(b => b.addEventListener('click', () => montrerInstallation(b.dataset.mac)));
    const opts = $('#eqMacPersonne'); const avant = opts.value; opts.innerHTML = '';
    equipe.personnes.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = (p.etat.profil && p.etat.profil.nom) || p.id; opts.appendChild(o); });
    opts.value = personne(avant) ? avant : courant;
    commande(); remplirVadrouille(); apercuIphone();
  }
  $('#personne').addEventListener('change', e => {
    if (e.target.value === '+') { e.target.value = courant; ouvrirAjout(); return; }
    selectionner(e.target.value);
  });

  /* les modifications faites dans le studio vont dans la fiche de la personne affichée */
  (window.STUDIO_HOOKS = window.STUDIO_HOOKS || []).push(evt => {
    if (evt === 'connexion') { demarrer(); return; }
    if (evt === 'change' && equipe && courant) {
      const p = personne(courant); if (!p) return;
      p.etat = S.clone(S.etat); modifie.add(courant); brouillons[courant] = p.etat; garderBrouillons(); majBarre(); listePersonnesLeger();
    }
  });
  let tLeger;
  function listePersonnesLeger() { clearTimeout(tLeger); tLeger = setTimeout(() => { const n = (S.etat.profil && S.etat.profil.nom); const o = $('#personne option[value="' + courant + '"]'); if (o && n) o.textContent = n; listePersonnes(); }, 400); }

  function majBarre() {
    const b = $('#publier'), info = $('#publierInfo');
    $('#copier').classList.toggle('primaire', !(equipe && courant));
    if (!equipe || !courant) { b.style.display = 'none'; info.textContent = ''; return; }
    const p = personne(courant), prenom = ((p.etat.profil && p.etat.profil.nom) || p.id).split(' ')[0];
    b.style.display = '';
    b.textContent = 'Publier pour ' + prenom;
    b.classList.toggle('primaire', modifie.has(courant) || !p.version);
    info.textContent = modifie.has(courant) ? 'Modifications pas encore publiées.' : p.version ? 'Publiée ' + quand(p.publie) + ' : les Mac équipés la reçoivent en une minute environ.' : '';
  }

  /* ---------- publication ---------- */
  async function publier(ids, message) {
    for (const id of ids) {
      const p = personne(id);
      if (p.etat.profil && p.etat.profil.photo && p.etat.profil.photo.startsWith('data:')) throw new Error('la photo de ' + (p.etat.profil.nom || id) + ' n’est pas encore en ligne (onglet Contenu › Mettre la photo en ligne)');
      const html = SIG.rendre(p.etat, S.camps(), { personne: id });
      const version = await empreinte(html);
      if (version !== p.version) {
        await ecrire('sig/' + id + '.mailsignature', S.b64utf8(fichierMail(html)), message || ('Signature de ' + (p.etat.profil.nom || id)));
        p.version = version; p.publie = new Date().toISOString();
        await ecrire('sig/' + id + '.json', S.b64utf8(JSON.stringify({ version, publie: p.publie, nom: p.etat.profil.nom }, null, 2) + '\n'), 'Signature de ' + (p.etat.profil.nom || id) + ' : version ' + version);
        await ecrire('sig/' + id + '.html', S.b64utf8(html), 'Signature de ' + (p.etat.profil.nom || id) + ' : aperçu');
      }
      modifie.delete(id); delete brouillons[id];
    }
    garderBrouillons();
    await ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), message || 'Signatures de l’équipe : réglages');
    await publierLive(ids);
  }

  /* Bannière « vivante » de chaque personne : une image et un lien publics à adresse fixe (live/<id>.png et .html),
     remplacés ici et chaque matin. Les signatures (Mac et iPhone) les appellent : la bannière change à distance. */
  const redirection = lien => {
    const l = String(lien).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="robots" content="noindex">' +
      '<meta http-equiv="refresh" content="0; url=' + l + '"><title>Initiatives-Cœur</title></head>' +
      '<body><p><a href="' + l + '">Initiatives-Cœur</a></p></body></html>\n';
  };
  function campagneDe(p) {
    const data = S.campagnes || { campagnes: S.camps() }, a = (p.etat && p.etat.actu) || {};
    let cid = null;
    if (a.mode === 'auto') { const cj = SIG.actuDuJour(data); cid = cj && cj.id; }
    else if (a.mode === 'fixe') cid = a.id;
    return (data.campagnes || []).find(x => x.id === cid) || null;
  }
  async function publierLive(ids) {
    const f = await lireR(PUB, 'signature/live/personnes.json');
    const conf = f ? JSON.parse(S.utf8b64(f.content)) : {};
    for (const id of ids) {
      const p = personne(id), a = (p.etat && p.etat.actu) || {}, camp = campagneDe(p);
      const img = await lireR(PUB, 'signature/actu/bannieres/' + (camp ? camp.id : '_slogan') + '.png');
      if (img) await ecrireR(PUB, 'signature/live/' + id + '.png', img.content.replace(/\s/g, ''), 'Signature : bannière de ' + id, true);
      await ecrireR(PUB, 'signature/live/' + id + '.html', S.b64utf8(redirection(camp ? camp.lien : 'https://www.initiatives-coeur.fr')), 'Signature : lien de la bannière de ' + id, true);
      conf[id] = a.mode === 'auto' ? { mode: 'auto' } : a.mode === 'fixe' ? { mode: 'fixe', campagne: a.id } : { mode: 'aucune' };
    }
    await ecrireR(PUB, 'signature/live/personnes.json', S.b64utf8(JSON.stringify(conf, null, 2) + '\n'), 'Signature : bannières de l’équipe', true);
  }
  window.STUDIO_SORTIE = () => (equipe && courant ? { personne: courant } : {});
  async function bouton(btn, texte, fn) {
    const t0 = btn.textContent; btn.disabled = true; btn.textContent = texte;
    try { await fn(); } catch (e) { S.toast('Échec : ' + e.message, 6000); }
    btn.disabled = false; btn.textContent = t0; listePersonnes(); majBarre();
  }
  $('#publier').addEventListener('click', e => bouton(e.target, 'Publication…', async () => {
    await publier([courant]);
    S.toast('Publié ✓ Les Mac équipés reçoivent la nouvelle signature d’ici une minute.', 5000);
  }));
  $('#eqPublierTout').addEventListener('click', e => bouton(e.target, 'Publication…', async () => {
    await publier(equipe.personnes.map(p => p.id), 'Signatures de toute l’équipe');
    S.toast('Toutes les signatures sont publiées ✓', 4000);
  }));
  $('#eqAppliquer').addEventListener('click', e => bouton(e.target, 'Application…', async () => {
    const src = personne(courant).etat;
    equipe.personnes.forEach(p => {
      if (p.id === courant) return;
      const garde = { profil: p.etat.profil };
      p.etat = Object.assign(S.clone(src), garde);
      modifie.add(p.id); brouillons[p.id] = p.etat;
    });
    garderBrouillons();
    S.toast('Modèle, style, réseaux et actualité recopiés pour toute l’équipe. Publie pour les envoyer.', 5000);
  }));

  /* ---------- création de l'espace équipe ---------- */
  $('#eqCreerBtn').addEventListener('click', e => bouton(e.target, 'Création…', async () => {
    const r = await api('user/repos', { method: 'POST', body: JSON.stringify({ name: DEPOT.split('/')[1], private: true, auto_init: true, description: 'Signatures mail de l’équipe Initiatives-Cœur (privé : coordonnées)' }) });
    if (!r.ok && r.status !== 422) { const t = await r.text(); throw new Error('GitHub ' + r.status + ' ' + t.slice(0, 120)); }
    await new Promise(ok => setTimeout(ok, 1500));
    const moi = S.clone(S.etat);
    const id = slug(((moi.profil && moi.profil.nom) || 'moi').split(' ')[0]) || 'moi';
    equipe = { personnes: [{ id, etat: moi, signatureMail: 'Signature IC' }] };
    await ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Espace équipe créé');
    await ecrire('README.md', S.b64utf8('# Signatures de l’équipe Initiatives-Cœur\n\nDépôt privé géré par le Studio signature (https://initiativescoeur.github.io/planning/signature/).\nNe pas modifier à la main.\n'), 'README');
    selectionner(id); afficherBloc('liste');
    S.toast('Espace équipe créé ✓ Ajoute maintenant les autres personnes.', 4500);
  }));
  $('#eqVideBtn').addEventListener('click', e => bouton(e.target, 'Ajout…', async () => {
    const moi = S.clone(S.etat), id = slug(((moi.profil && moi.profil.nom) || 'moi').split(' ')[0]) || 'moi';
    equipe = { personnes: [{ id, etat: moi, signatureMail: 'Signature IC' }] };
    await ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Première personne');
    selectionner(id); afficherBloc('liste');
  }));

  /* ---------- ajout / suppression ---------- */
  function ouvrirAjout() {
    document.querySelector('.onglets button[data-t="equipe"]').click();
    $('#eqAjout').style.display = 'block'; $('#eqNouveauNom').focus();
  }
  $('#eqAjouterOuvrir').addEventListener('click', ouvrirAjout);
  $('#eqAjouterAnnuler').addEventListener('click', () => { $('#eqAjout').style.display = 'none'; });
  $('#eqAjouter').addEventListener('click', e => bouton(e.target, 'Ajout…', async () => {
    const nom = $('#eqNouveauNom').value.trim(), email = $('#eqNouveauMail').value.trim();
    if (!nom) throw new Error('indique au moins le prénom et le nom');
    let id = slug(nom.split(' ')[0]) || slug(nom); if (personne(id)) id = slug(nom);
    if (personne(id)) throw new Error('cette personne existe déjà');
    const e2 = S.clone(personne(courant) ? personne(courant).etat : S.etat);
    e2.profil = Object.assign({}, e2.profil, { nom, email, titre: '', mobile: '', fixe: '', photo: '' });
    equipe.personnes.push({ id, etat: e2, signatureMail: 'Signature IC' });
    await ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Ajout de ' + nom);
    $('#eqNouveauNom').value = ''; $('#eqNouveauMail').value = ''; $('#eqAjout').style.display = 'none';
    selectionner(id);
    S.toast(nom + ' ajouté(e) ✓ Complète sa fonction et son mobile dans l’onglet Contenu, puis publie.', 5000);
  }));
  $('#eqSupprimer').addEventListener('click', e => bouton(e.target, 'Suppression…', async () => {
    const p = personne(courant); if (!p) return;
    if (equipe.personnes.length < 2) throw new Error('il faut garder au moins une personne');
    if (!confirm('Retirer ' + ((p.etat.profil && p.etat.profil.nom) || p.id) + ' de l’équipe ? Sa signature Mail ne se mettra plus à jour.')) return;
    equipe.personnes = equipe.personnes.filter(x => x.id !== p.id);
    await ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Retrait de ' + p.id);
    selectionner(equipe.personnes[0].id);
  }));

  /* ---------- installation sur un Mac ---------- */
  let cleMac = ''; try { cleMac = localStorage.getItem(LS_CLEMAC) || ''; } catch (e) { }
  $('#eqCleMac').value = cleMac;
  $('#eqCleMac').addEventListener('input', e => { cleMac = e.target.value.trim(); try { localStorage.setItem(LS_CLEMAC, cleMac); } catch (er) { } commande(); });
  $('#eqMacPersonne').addEventListener('change', () => commande());
  $('#eqNomSignature').addEventListener('input', e => {
    const p = personne($('#eqMacPersonne').value); if (!p) return;
    p.signatureMail = e.target.value; commande(); clearTimeout(e.target._t);
    e.target._t = setTimeout(() => ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Nom de signature Mail de ' + p.id).catch(() => { }), 1500);
  });
  function montrerInstallation(id) {
    $('#eqMacPersonne').value = id; commande();
    $('#eqMac').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function commande() {
    const p = equipe && personne($('#eqMacPersonne').value);
    const zone = $('#eqCommande');
    if (!p) { zone.value = ''; return; }
    const nomSig = p.signatureMail || 'Signature IC';
    if (document.activeElement !== $('#eqNomSignature')) $('#eqNomSignature').value = nomSig;
    $('#eqNomSignatureRappel').textContent = nomSig;
    zone.value = cleMac
      ? `curl -fsSL ${INSTALLEUR} | zsh -s -- --personne ${p.id} --signature "${nomSig.replace(/"/g, '')}" --cle ${cleMac}`
      : '(colle d’abord la clé de lecture des Mac, étape 1)';
  }
  $('#eqCopierCommande').addEventListener('click', async () => {
    if (!cleMac) return S.toast('Colle d’abord la clé de lecture des Mac (étape 1)');
    try { await navigator.clipboard.writeText($('#eqCommande').value); S.toast('Commande copiée ✓ Colle-la dans le Terminal du Mac.'); }
    catch (e) { $('#eqCommande').select(); S.toast('Sélectionnée : fais ⌘C'); }
  });

  /* ---------- iPhone ---------- */
  function versionIphone(p, pourCopie) {
    const e = S.clone(p.etat); e.modele = 'telephone';
    return SIG.rendre(e, S.camps(), pourCopie ? { personne: p.id } : {});
  }
  function apercuIphone() {
    const p = equipe && personne(courant), box = $('#eqApercuIphone');
    if (!box) return;
    box.innerHTML = p ? versionIphone(p, false) : '';
    const prenom = p ? ((p.etat.profil && p.etat.profil.nom) || p.id).split(' ')[0] : '';
    $('#eqCopierIphone').textContent = 'Copier la signature iPhone' + (prenom ? ' de ' + prenom : '');
  }
  $('#eqCopierIphone').addEventListener('click', async () => {
    const p = personne(courant); if (!p) return;
    if (!p.version) return S.toast('Publie d’abord cette signature (bouton Publier), puis copie-la.', 4500);
    const html = versionIphone(p, true), tmp = document.createElement('div'); tmp.innerHTML = html;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([tmp.innerText], { type: 'text/plain' }) })]);
      S.toast('Copiée ✓ Réglages › Apps › Mail › Signature, puis Coller.', 4500);
    } catch (e) {
      const box = $('#eqApercuIphone'); box.innerHTML = html;
      const r = document.createRange(); r.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { document.execCommand('copy'); S.toast('Copiée ✓ Réglages › Apps › Mail › Signature, puis Coller.', 4500); } catch (er) { S.toast('Sélectionne l’aperçu puis Copier'); }
      sel.removeAllRanges(); apercuIphone();
    }
  });

  /* ---------- en vadrouille : changer une bannière ou une variante et publier ---------- */
  function remplirVadrouille() {
    if (!equipe) return;
    const pour = $('#vaPour'), av = pour.value; pour.innerHTML = '';
    equipe.personnes.forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = (p.etat.profil && p.etat.profil.nom) || p.id; pour.appendChild(o); });
    const tous = document.createElement('option'); tous.value = '*'; tous.textContent = 'Toute l’équipe'; pour.appendChild(tous);
    pour.value = av && (av === '*' || personne(av)) ? av : courant;
    const ban = $('#vaBanniere'), bv = ban.value; ban.innerHTML = '';
    const cj = SIG.actuDuJour(S.campagnes || { campagnes: S.camps() });
    [['', 'Ne pas changer'], ['auto', 'Automatique' + (cj ? ' (aujourd’hui : ' + cj.titre + ')' : '')]]
      .concat(S.camps().filter(c => c.active !== false).map(c => ['c:' + c.id, c.titre]))
      .concat([['aucune', 'Aucune bannière']])
      .forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; ban.appendChild(o); });
    ban.value = [...ban.options].some(o => o.value === bv) ? bv : '';
    const va = $('#vaVariante'), vv = va.value; va.innerHTML = '';
    const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Ne pas changer'; va.appendChild(o0);
    Object.keys(equipe.variantes || {}).sort().forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; va.appendChild(o); });
    va.value = [...va.options].some(o => o.value === vv) ? vv : '';
    const liste = $('#eqVariantes'); liste.innerHTML = '';
    Object.keys(equipe.variantes || {}).sort().forEach(n => {
      const b = document.createElement('span'); b.className = 'badge'; b.style.cssText = 'display:inline-flex;gap:6px;align-items:center;margin:0 6px 6px 0;font-size:12px';
      b.innerHTML = SIG.esc(n) + ' <a href="#" title="Supprimer cette variante" style="text-decoration:none">✕</a>';
      b.querySelector('a').addEventListener('click', ev => { ev.preventDefault(); delete equipe.variantes[n]; ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Variante supprimée : ' + n).then(remplirVadrouille).catch(er => S.toast('Échec : ' + er.message)); });
      liste.appendChild(b);
    });
  }
  $('#vaPublier').addEventListener('click', e => bouton(e.target, 'Publication…', async () => {
    const pour = $('#vaPour').value, ban = $('#vaBanniere').value, va = $('#vaVariante').value;
    if (!ban && !va) throw new Error('choisis une bannière ou une variante à appliquer');
    const ids = pour === '*' ? equipe.personnes.map(p => p.id) : [pour];
    ids.forEach(id => {
      const p = personne(id);
      if (va && equipe.variantes && equipe.variantes[va]) p.etat = Object.assign(S.clone(equipe.variantes[va]), { profil: p.etat.profil });
      if (ban) {
        p.etat.actu = Object.assign({}, p.etat.actu || {}, ban === 'auto' ? { mode: 'auto' } : ban === 'aucune' ? { mode: 'aucune' } : { mode: 'fixe', id: ban.slice(2) });
      }
      modifie.add(id); brouillons[id] = p.etat;
    });
    garderBrouillons();
    if (ids.includes(courant)) S.charger(personne(courant).etat);
    await publier(ids, 'En vadrouille : ' + (va || '') + (ban ? ' bannière ' + ban : ''));
    $('#vaBanniere').value = ''; $('#vaVariante').value = '';
    S.toast('Publié ✓ Sur iPhone la bannière change tout de suite ; sur Mac, la signature arrive dans la minute.', 5500);
  }));
  $('#eqVarianteEnregistrer').addEventListener('click', e => bouton(e.target, 'Enregistrement…', async () => {
    const nom = $('#eqVarianteNom').value.trim(); if (!nom) throw new Error('donne un nom à la variante');
    const v = S.clone(S.etat); delete v.profil;
    equipe.variantes = equipe.variantes || {}; equipe.variantes[nom] = v;
    await ecrire('equipe.json', S.b64utf8(JSON.stringify(equipe, null, 2) + '\n'), 'Variante d’équipe : ' + nom);
    $('#eqVarianteNom').value = ''; remplirVadrouille();
    S.toast('Variante « ' + nom + ' » enregistrée pour toute l’équipe ✓', 4000);
  }));

  /* ---------- connexion depuis l'onglet Équipe ---------- */
  $('#eqConnecter').addEventListener('click', async () => { if (await S.connecter($('#eqJeton').value)) $('#eqJeton').value = ''; });
  $('#eqReessayer').addEventListener('click', demarrer);

  if (S.jeton) demarrer(); else afficherBloc('connexion');
})();
