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
  const chemin = p => p.split('/').map(encodeURIComponent).join('/');
  async function lire(p) {
    const r = await api('repos/' + DEPOT + '/contents/' + chemin(p) + '?ref=main&t=' + Date.now());
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('GitHub ' + r.status);
    return r.json();
  }
  async function ecrire(p, b64, message) {
    const ex = await lire(p);
    const body = { message, content: b64, branch: 'main' };
    if (ex) body.sha = ex.sha;
    const r = await api('repos/' + DEPOT + '/contents/' + chemin(p), { method: 'PUT', body: JSON.stringify(body) });
    if (!r.ok) { const t = await r.text(); throw new Error('GitHub ' + r.status + ' ' + t.slice(0, 160)); }
    return r.json();
  }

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
    commande();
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
      const html = SIG.rendre(p.etat, S.camps(), {});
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
  }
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

  /* ---------- connexion depuis l'onglet Équipe ---------- */
  $('#eqConnecter').addEventListener('click', async () => { if (await S.connecter($('#eqJeton').value)) $('#eqJeton').value = ''; });
  $('#eqReessayer').addEventListener('click', demarrer);

  if (S.jeton) demarrer(); else afficherBloc('connexion');
})();
