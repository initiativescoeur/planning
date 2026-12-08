/* Studio signature Initiatives-Cœur — interface. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const LS = 'sigstudio:v1', LS_JETON = 'sigstudio:jeton';
  const REPO = 'initiativescoeur/planning', DOSSIER = 'signature/';
  const BASE = SIG.BASE;

  const DEFAUT = {
    modele: 'classique',
    profil: { nom: 'Prénom NOM', titre: 'Fonction', entite: 'Initiatives-Cœur', mobile: '', fixe: '', email: '',
      site: 'initiatives-coeur.fr', siteUrl: 'https://www.initiatives-coeur.fr', adresse: 'Lorient La Base · 56100 Lorient', libelleAdresse: 'Base', photo: '' },
    style: { accent: '#BF0C1C', encre: '#1C1B1D', police: 'Helvetica,Arial,sans-serif', taille: 'm', libelles: 'texte', pictos: 'rouge', logo: true, afficherEntite: false },
    reseaux: {
      facebook: { on: true, url: 'https://www.facebook.com/initiativescoeur' },
      instagram: { on: true, url: 'https://www.instagram.com/initiativescoeur/' },
      linkedin: { on: true, url: 'https://www.linkedin.com/company/initiatives-c%C5%93ur/' },
      youtube: { on: true, url: 'https://www.youtube.com/user/initiativestv' },
      tiktok: { on: true, url: 'https://www.tiktok.com/@initiativescoeur' },
      threads: { on: false, url: 'https://www.threads.net/@initiativescoeur' },
      x: { on: false, url: 'https://twitter.com/initiativecoeur' }
    },
    accroche: { on: true, texte: 'Défier les océans pour sauver les enfants' },
    bouton: { on: false, texte: 'Suivre Violette en direct', url: 'https://live.initiatives-coeur.fr' },
    actu: { mode: 'aucune', id: '', largeur: '420' },
    mentions: { eco: false, legal: '' }
  };
  const ACCENTS = [
    ['#BF0C1C', 'Rouge du logo'], ['#EF293B', 'Rouge vif du site'], ['#1C1B1D', 'Noir'], ['#1F3A5F', 'Bleu marine'], ['#0E7C86', 'Océan']
  ];

  const clone = o => JSON.parse(JSON.stringify(o));
  function fusion(def, o) {
    if (o === undefined || o === null) return clone(def);
    if (typeof def !== 'object' || Array.isArray(def)) return o;
    const r = {};
    for (const k of Object.keys(def)) r[k] = fusion(def[k], o[k]);
    for (const k of Object.keys(o)) if (!(k in r)) r[k] = o[k];
    return r;
  }
  const lire = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  function ecrire(o, p, v) { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => (a[k] = a[k] || {}), o)[last] = v; }
  const b64utf8 = s => btoa(unescape(encodeURIComponent(s)));
  const utf8b64 = s => decodeURIComponent(escape(atob(s.replace(/\s/g, ''))));

  /* ---------- état ---------- */
  let store = { courant: null, variantes: {}, nom: '' };
  try { store = Object.assign(store, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { }
  let etat = fusion(DEFAUT, store.courant);
  let camp = null; // contenu de actu/campagnes.json
  const vue = { appareil: 'ordi', theme: 'clair' };

  // Lien personnel : #p=… (le profil n'est jamais stocké sur le serveur)
  if (location.hash.startsWith('#p=')) {
    try { etat = fusion(DEFAUT, JSON.parse(utf8b64(decodeURIComponent(location.hash.slice(3))))); store.nom = ''; } catch (e) { console.warn(e); }
    history.replaceState(null, '', location.pathname + location.search);
  }
  function sauver() { store.courant = etat; try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) { } }

  /* ---------- toast ---------- */
  let tt;
  function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms || 2600); }

  /* ---------- rendu ---------- */
  const camps = () => (camp && camp.campagnes) || [];
  function rendu() {
    const dark = vue.theme === 'sombre';
    $('#signature').innerHTML = SIG.rendre(etat, camps(), { dark });
    $('#fenetre').classList.toggle('mobile', vue.appareil === 'mobile');
    $('#fenetre').classList.toggle('sombre', dark);
    $('#noteSombre').style.display = dark ? 'block' : 'none';
    ajuster();
    galerie();
    majPhoto();
  }
  function changer() { sauver(); rendu(); (window.STUDIO_HOOKS || []).forEach(f => { try { f('change'); } catch (e) { console.error(e); } }); }
  // Réduit l'aperçu quand la signature dépasse (comme Mail sur iPhone).
  function ajuster() {
    const sig = $('#signature'), corps = sig.parentElement, t = sig.firstElementChild;
    sig.style.zoom = '';
    if (!t) return;
    const cs = getComputedStyle(corps), dispo = corps.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const r = t.scrollWidth > dispo ? dispo / t.scrollWidth : 1;
    if (r < 1) sig.style.zoom = r.toFixed(3);
    $('#noteZoom').style.display = r < 1 ? 'block' : 'none';
  }
  window.addEventListener('resize', ajuster);

  /* ---------- onglets ---------- */
  $$('.onglets button').forEach(b => b.addEventListener('click', () => {
    $$('.onglets button').forEach(x => x.setAttribute('aria-selected', x === b));
    $$('.onglet').forEach(o => o.classList.toggle('actif', o.dataset.t === b.dataset.t));
  }));

  /* ---------- champs liés ---------- */
  function remplirChamps() {
    $$('[data-k]').forEach(el => {
      const v = lire(etat, el.dataset.k);
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.dataset.k === 'profil.photo' && String(v || '').startsWith('data:')) { el.value = ''; el.placeholder = 'Photo importée (pas encore en ligne)'; }
      else { el.value = v == null ? '' : v; if (el.dataset.k === 'profil.photo') el.placeholder = 'https://…/photo.png'; }
    });
    $$('[data-seg]').forEach(seg => {
      const v = lire(etat, seg.dataset.seg);
      seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    });
    $$('#actuMode input').forEach(r => { r.checked = r.value === etat.actu.mode; });
    $('#actuFixeChamp').style.display = etat.actu.mode === 'fixe' ? 'block' : 'none';
    if ($('#actuFixe').options.length) $('#actuFixe').value = etat.actu.id || '';
    accents(); reseaux();
  }
  $$('[data-k]').forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
    ecrire(etat, el.dataset.k, el.type === 'checkbox' ? el.checked : el.value);
    changer();
  }));
  $$('[data-seg]').forEach(seg => seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    ecrire(etat, seg.dataset.seg, b.dataset.v);
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    changer();
  }));

  /* ---------- galerie ---------- */
  function galerie() {
    const g = $('#galerie');
    if (!g.children.length) {
      SIG.MODELES.forEach(m => {
        const b = document.createElement('button');
        b.className = 'modele'; b.dataset.m = m.id;
        b.innerHTML = `<div class="vign"><div></div></div><div class="leg"><b>${m.nom}</b><span>${m.desc}</span></div>`;
        b.addEventListener('click', () => { etat.modele = m.id; changer(); });
        g.appendChild(b);
      });
    }
    $$('#galerie .modele').forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.m === etat.modele);
      b.querySelector('.vign>div').innerHTML = SIG.rendre(Object.assign(clone(etat), { modele: b.dataset.m, actu: { mode: 'aucune' }, mentions: {} }), camps());
    });
  }

  /* ---------- couleurs ---------- */
  function accents() {
    const box = $('#accents'); box.innerHTML = '';
    ACCENTS.forEach(([c, n]) => {
      const b = document.createElement('button');
      b.style.background = c; b.title = n; b.setAttribute('aria-label', n);
      b.setAttribute('aria-pressed', etat.style.accent.toLowerCase() === c.toLowerCase());
      b.addEventListener('click', () => { etat.style.accent = c; accents(); changer(); });
      box.appendChild(b);
    });
    const p = document.createElement('input'); p.type = 'color'; p.value = etat.style.accent; p.title = 'Autre couleur';
    p.addEventListener('input', () => { etat.style.accent = p.value; changer(); });
    p.addEventListener('change', accents);
    box.appendChild(p);
  }

  /* ---------- réseaux ---------- */
  function reseaux() {
    const box = $('#reseaux'); box.innerHTML = '';
    SIG.RESEAUX.forEach(r => {
      const d = etat.reseaux[r.k] || (etat.reseaux[r.k] = { on: false, url: '' });
      const row = document.createElement('div'); row.className = 'reseau';
      row.innerHTML = `<img src="img/r/${etat.style.pictos || 'rouge'}-${r.k}.png" alt=""><b>${r.n}</b><input type="url" value="${SIG.esc(d.url)}" placeholder="Lien vers la page ${r.n}"><label class="sw"><input type="checkbox" ${d.on ? 'checked' : ''}><i></i></label>`;
      row.querySelector('input[type=url]').addEventListener('input', e => { d.url = e.target.value; changer(); });
      row.querySelector('input[type=checkbox]').addEventListener('change', e => { d.on = e.target.checked; changer(); });
      box.appendChild(row);
    });
  }

  /* ---------- bouton d'action ---------- */
  $('#boutonModeles').addEventListener('change', e => {
    if (!e.target.value) return;
    const [t, u] = e.target.value.split('|');
    etat.bouton = { on: true, texte: t, url: u };
    e.target.value = ''; remplirChamps(); changer();
  });

  /* ---------- photo ---------- */
  function majPhoto() {
    const r = $('#photoApercu'), src = etat.profil.photo;
    r.style.backgroundImage = src ? `url("${src.replace(/"/g, '%22')}")` : '';
    r.textContent = src ? '' : '👤';
    $('#photoRecadrer').style.display = src ? '' : 'none';
    $('#photoRetirer').style.display = src ? '' : 'none';
    const locale = !!(src && src.startsWith('data:'));
    $('#photoInfo').textContent = locale ? 'Photo visible ici seulement : mets-la en ligne pour que tes destinataires la voient.' : '';
    $('#photoEnLigne').style.display = locale ? 'block' : 'none';
    if (!locale) $('#photoCle').style.display = 'none';
  }
  async function televerserPhoto(data) {
    const nom = 'photos/' + (etat.profil.nom || 'photo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36) + '.png';
    const b = $('#photoPublier'); b.disabled = true; b.textContent = 'Mise en ligne…';
    try {
      await ecrireFichier(DOSSIER + nom, data.split(',')[1], 'Signature : photo de ' + (etat.profil.nom || 'profil'));
      etat.profil.photo = BASE + nom;
      remplirChamps(); changer();
      toast('Photo en ligne ✓ Elle s’affiche chez tes destinataires d’ici une minute. Recopie ensuite la signature.', 5500);
    } catch (err) { toast('Échec de la mise en ligne : ' + err.message, 5000); }
    b.disabled = false; b.textContent = 'Mettre la photo en ligne';
  }
  $('#photoPublier').addEventListener('click', () => {
    if (JETON) return televerserPhoto(etat.profil.photo);
    $('#photoCle').style.display = 'block'; $('#photoJeton').focus();
  });
  $('#photoConnecter').addEventListener('click', async () => {
    if (await connecter($('#photoJeton').value)) { $('#photoJeton').value = ''; $('#photoCle').style.display = 'none'; televerserPhoto(etat.profil.photo); }
  });
  $('#photoChoisir').addEventListener('click', () => $('#photoFichier').click());
  $('#photoRetirer').addEventListener('click', () => { etat.profil.photo = ''; source = null; remplirChamps(); changer(); });
  $('#photoFichier').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { ouvrirRecadrage(preparer(await chargerImage(URL.createObjectURL(f))), null); }
    catch (err) { toast('Image illisible : essaie une photo JPEG ou PNG', 4000); }
  });
  $('#photoRecadrer').addEventListener('click', async () => {
    if (source) return ouvrirRecadrage(source.cv, source.reglage);
    try { ouvrirRecadrage(preparer(await chargerImage(etat.profil.photo)), null); }
    catch (err) { toast('Réimporte la photo pour la recadrer', 3500); }
  });

  /* Recadrage : on déplace et on zoome l'image sous un masque rond. */
  let source = null;            // { cv: image d'origine (réduite), reglage: dernier cadrage }
  const R = { cv: null, rot: 0, zoom: 1, ox: 0, oy: 0, s0: 1, S: 0, m: 0, C: 0, pointeurs: new Map(), pinch: null };
  function preparer(img) {
    const max = 2000, k = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round((img.naturalWidth || img.width) * k); cv.height = Math.round((img.naturalHeight || img.height) * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  }
  function pivoter(cv, rot) {
    if (!rot) return cv;
    const o = document.createElement('canvas'), q = rot % 180 !== 0;
    o.width = q ? cv.height : cv.width; o.height = q ? cv.width : cv.height;
    const x = o.getContext('2d'); x.translate(o.width / 2, o.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(cv, -cv.width / 2, -cv.height / 2);
    return o;
  }
  let vueRot = null;
  function ouvrirRecadrage(cv, reglage) {
    R.cv = cv; R.rot = reglage ? reglage.rot : 0;
    $('#recadrage').hidden = false;
    requestAnimationFrame(() => {
      mesurer(); construire();
      if (reglage) { R.zoom = reglage.zoom; R.ox = reglage.fx * R.S; R.oy = reglage.fy * R.S; }
      else { R.zoom = 1; centrer(); }
      $('#zoomPhoto').value = R.zoom; borner(); dessinerCadre();
    });
  }
  function mesurer() { const c = $('#cadre'); R.S = c.clientWidth; R.m = R.S * 0.08; R.C = R.S - 2 * R.m; }
  function construire() {
    vueRot = pivoter(R.cv, R.rot);
    R.s0 = Math.max(R.C / vueRot.width, R.C / vueRot.height);
    $('#cadreImg').src = vueRot.toDataURL('image/jpeg', 0.9);
  }
  const echelle = () => R.s0 * R.zoom;
  function centrer() { const k = echelle(); R.ox = (R.S - vueRot.width * k) / 2; R.oy = (R.S - vueRot.height * k) / 2.4; }
  function borner() {
    const k = echelle(), w = vueRot.width * k, h = vueRot.height * k;
    R.ox = Math.min(R.m, Math.max(R.m + R.C - w, R.ox));
    R.oy = Math.min(R.m, Math.max(R.m + R.C - h, R.oy));
  }
  function dessinerCadre() {
    const k = echelle(), i = $('#cadreImg');
    i.style.width = vueRot.width * k + 'px'; i.style.height = vueRot.height * k + 'px';
    i.style.transform = `translate(${R.ox}px, ${R.oy}px)`;
  }
  function zoomer(z, cx, cy) {
    z = Math.min(5, Math.max(1, z));
    cx = cx == null ? R.S / 2 : cx; cy = cy == null ? R.S / 2 : cy;
    const k1 = echelle(); const ux = (cx - R.ox) / k1, uy = (cy - R.oy) / k1;
    R.zoom = z; const k2 = echelle();
    R.ox = cx - ux * k2; R.oy = cy - uy * k2;
    $('#zoomPhoto').value = z; borner(); dessinerCadre();
  }
  $('#zoomPhoto').addEventListener('input', e => zoomer(parseFloat(e.target.value)));
  $('#tournerPhoto').addEventListener('click', () => { R.rot = (R.rot + 90) % 360; construire(); R.zoom = 1; $('#zoomPhoto').value = 1; centrer(); borner(); dessinerCadre(); });
  const cadre = $('#cadre');
  const posLocale = e => { const r = cadre.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cadre.addEventListener('pointerdown', e => { cadre.setPointerCapture(e.pointerId); R.pointeurs.set(e.pointerId, posLocale(e)); cadre.classList.add('prise'); });
  cadre.addEventListener('pointermove', e => {
    if (!R.pointeurs.has(e.pointerId)) return;
    const avant = R.pointeurs.get(e.pointerId), apres = posLocale(e);
    R.pointeurs.set(e.pointerId, apres);
    if (R.pointeurs.size === 1) { R.ox += apres[0] - avant[0]; R.oy += apres[1] - avant[1]; borner(); dessinerCadre(); }
    else if (R.pointeurs.size === 2) {
      const [a, b] = [...R.pointeurs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (R.pinch) zoomer(R.zoom * d / R.pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      R.pinch = d;
    }
  });
  const lacher = e => { R.pointeurs.delete(e.pointerId); if (R.pointeurs.size < 2) R.pinch = null; if (!R.pointeurs.size) cadre.classList.remove('prise'); };
  cadre.addEventListener('pointerup', lacher); cadre.addEventListener('pointercancel', lacher);
  cadre.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = posLocale(e); zoomer(R.zoom * Math.exp(-e.deltaY * 0.0025), x, y); }, { passive: false });
  window.addEventListener('resize', () => { if ($('#recadrage').hidden) return; const f = [R.ox / R.S, R.oy / R.S]; mesurer(); R.s0 = Math.max(R.C / vueRot.width, R.C / vueRot.height); R.ox = f[0] * R.S; R.oy = f[1] * R.S; borner(); dessinerCadre(); });
  $('#annulerRecadrage').addEventListener('click', () => { $('#recadrage').hidden = true; });
  $('#recadrage').addEventListener('click', e => { if (e.target.id === 'recadrage') $('#recadrage').hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#recadrage').hidden) $('#recadrage').hidden = true; });
  $('#validerRecadrage').addEventListener('click', async () => {
    const O = 240, out = document.createElement('canvas'); out.width = out.height = O;
    const x = out.getContext('2d'), k = echelle(), f = O / R.C;
    x.beginPath(); x.arc(O / 2, O / 2, O / 2, 0, Math.PI * 2); x.closePath(); x.clip();
    x.imageSmoothingQuality = 'high';
    x.drawImage(vueRot, (R.ox - R.m) * f, (R.oy - R.m) * f, vueRot.width * k * f, vueRot.height * k * f);
    source = { cv: R.cv, reglage: { rot: R.rot, zoom: R.zoom, fx: R.ox / R.S, fy: R.oy / R.S } };
    $('#recadrage').hidden = true;
    await appliquerPhoto(out.toDataURL('image/png'));
  });
  async function appliquerPhoto(data) {
    etat.profil.photo = data;
    if (etat.modele === 'classique') etat.modele = 'portrait';
    remplirChamps(); changer();
    if (JETON) return televerserPhoto(data);
    toast('Photo recadrée ✓ Clique sur « Mettre la photo en ligne ».', 3500);
  }
  function chargerImage(src) { return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; }); }

  /* ---------- aperçu ---------- */
  $('#vueAppareil').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vue.appareil = b.dataset.v; $$('#vueAppareil button').forEach(x => x.setAttribute('aria-pressed', x === b)); rendu(); });
  $('#vueTheme').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vue.theme = b.dataset.v; $$('#vueTheme button').forEach(x => x.setAttribute('aria-pressed', x === b)); rendu(); });

  /* ---------- copie / export ---------- */
  const htmlSignature = () => SIG.rendre(etat, camps(), (window.STUDIO_SORTIE && window.STUDIO_SORTIE()) || {});
  function avertir() {
    if (etat.profil.photo && etat.profil.photo.startsWith('data:')) { toast('Attention : la photo n’est pas en ligne, elle ne s’affichera pas chez tes destinataires.', 5000); return true; }
    return false;
  }
  $('#copier').addEventListener('click', async () => {
    const html = htmlSignature();
    const tmp = document.createElement('div'); tmp.innerHTML = html; const texte = tmp.innerText;
    const fini = () => { if (!avertir()) toast('Signature copiée ✓ Colle-la dans ta messagerie.'); };
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([texte], { type: 'text/plain' }) })]);
        return fini();
      }
    } catch (e) { }
    const zone = $('#signature'), r = document.createRange();
    const sombre = vue.theme === 'sombre';
    if (sombre) zone.innerHTML = html;
    r.selectNodeContents(zone); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    try { document.execCommand('copy'); fini(); } catch (e) { toast('Sélectionne la signature puis ⌘C'); }
    s.removeAllRanges(); if (sombre) rendu();
  });
  $('#copierCode').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(htmlSignature()); if (!avertir()) toast('Code HTML copié ✓'); }
    catch (e) { toast('Copie impossible dans ce navigateur'); }
  });
  $('#telecharger').addEventListener('click', () => {
    const doc = `<!doctype html>\n<html><head><meta charset="utf-8"><title>Signature ${SIG.esc(etat.profil.nom)}</title></head><body>\n${htmlSignature()}\n</body></html>\n`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([doc], { type: 'text/html' }));
    a.download = 'signature-' + (etat.profil.nom || 'initiatives-coeur').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.html';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    avertir();
  });

  /* ---------- variantes ---------- */
  function listeVariantes() {
    const s = $('#variantes'); s.innerHTML = '';
    const o0 = document.createElement('option'); o0.value = ''; o0.textContent = 'Signature en cours'; s.appendChild(o0);
    Object.keys(store.variantes).sort().forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; s.appendChild(o); });
    s.value = store.nom && store.variantes[store.nom] ? store.nom : '';
    $('#nomVariante').value = store.nom || '';
  }
  $('#variantes').addEventListener('change', e => {
    const n = e.target.value; if (!n) return;
    etat = fusion(DEFAUT, clone(store.variantes[n])); store.nom = n;
    sauver(); remplirChamps(); rendu(); listeVariantes(); toast('Variante « ' + n + ' » chargée');
  });
  $('#enregistrer').addEventListener('click', () => {
    let n = ($('#nomVariante').value || '').trim();
    if (!n) n = store.nom || ({ classique: 'Nouveaux messages', compacte: 'Réponses' }[etat.modele] || SIG.MODELES.find(m => m.id === etat.modele).nom);
    store.variantes[n] = clone(etat); store.nom = n; sauver(); listeVariantes(); toast('Variante « ' + n + ' » enregistrée');
  });
  $('#supprimer').addEventListener('click', () => {
    const n = $('#variantes').value; if (!n) return toast('Choisis d’abord une variante');
    delete store.variantes[n]; if (store.nom === n) store.nom = ''; sauver(); listeVariantes(); toast('Variante supprimée');
  });
  $('#lienPerso').addEventListener('click', async () => {
    const e = clone(etat); if (e.profil.photo && e.profil.photo.startsWith('data:')) e.profil.photo = '';
    const url = location.origin + location.pathname + '#p=' + encodeURIComponent(b64utf8(JSON.stringify(e)));
    try { await navigator.clipboard.writeText(url); toast('Lien copié : il rouvre cette signature sur un autre appareil.', 3600); }
    catch (err) { prompt('Copie ce lien :', url); }
  });

  /* ---------- actualité ---------- */
  const aujourdHui = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const fmt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  function statut(c, jour, idJour) {
    if (!c.active) return ['brouillon', 'Brouillon'];
    if (c.id === idJour) return ['live', 'En ligne aujourd’hui'];
    if (c.debut && c.debut > jour) return ['avenir', 'À venir'];
    if (c.fin && c.fin < jour) return ['passe', 'Passée'];
    if (!c.debut && !c.fin) return ['', 'Permanente'];
    return ['', 'En attente'];
  }
  async function chargerCampagnes(depuisGithub) {
    try {
      if (depuisGithub && JETON) {
        const f = await lireFichier(DOSSIER + 'actu/campagnes.json');
        camp = JSON.parse(utf8b64(f.content));
      } else {
        const r = await fetch('actu/campagnes.json', { cache: 'no-store' });
        camp = await r.json();
      }
    } catch (e) { camp = camp || { campagnes: [] }; }
    afficherCampagnes(); rendu();
  }
  function afficherCampagnes() {
    const jour = aujourdHui(), cj = SIG.actuDuJour(camp, jour), idJour = cj && cj.id;
    const v = Date.now().toString(36).slice(-4);
    $('#actuJour').innerHTML = cj ? `<div class="camp" style="border:0;padding-top:0"><img src="actu/bannieres/${cj.id}.png?v=${v}" alt=""><div><div class="t">${SIG.esc(cj.titre)}</div><div class="d">Lien : ${SIG.esc(cj.lien)}</div></div></div>` : '';
    const sel = $('#actuFixe'); sel.innerHTML = '';
    camps().forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = c.titre; sel.appendChild(o); });
    if (etat.actu.id) sel.value = etat.actu.id;
    const box = $('#campagnes'); box.innerHTML = '';
    camps().slice().sort((a, b) => (a.debut || '0') < (b.debut || '0') ? -1 : 1).forEach(c => {
      const [cls, lib] = statut(c, jour, idJour);
      const d = document.createElement('div'); d.className = 'camp';
      d.innerHTML = `<img src="actu/bannieres/${c.id}.png?v=${v}" alt="" loading="lazy"><div><div class="t">${SIG.esc(c.titre)}</div><div class="d">${c.debut || c.fin ? 'Du ' + (fmt(c.debut) || '…') + ' au ' + (fmt(c.fin) || '…') : 'Sans date'} · priorité ${c.priorite || 0}</div></div>` +
        `<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><span class="badge ${cls}">${lib}</span>${JETON ? `<button class="btn petit" data-edit="${c.id}">Modifier</button>` : ''}</div>`;
      box.appendChild(d);
    });
    box.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editer(b.dataset.edit)));
  }
  $$('#actuMode input').forEach(r => r.addEventListener('change', () => {
    etat.actu.mode = r.value;
    if (r.value === 'fixe' && !etat.actu.id && camps().length) etat.actu.id = (SIG.actuDuJour(camp) || camps()[0]).id;
    remplirChamps(); changer();
  }));
  $('#actuFixe').addEventListener('change', e => { etat.actu.id = e.target.value; changer(); });

  /* ---------- administration GitHub ---------- */
  let JETON = '';
  try { JETON = localStorage.getItem(LS_JETON) || ''; } catch (e) { }
  async function gh(chemin, opts) {
    opts = opts || {};
    return fetch('https://api.github.com/repos/' + REPO + (chemin ? '/' + chemin : ''), Object.assign({}, opts, {
      headers: Object.assign({ Authorization: 'Bearer ' + JETON, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {})
    }));
  }
  async function lireFichier(p) {
    const r = await gh('contents/' + p.split('/').map(encodeURIComponent).join('/') + '?ref=main&t=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('GitHub ' + r.status);
    return r.json();
  }
  async function ecrireFichier(p, b64, message) {
    const ex = await lireFichier(p);
    const body = { message, content: b64, branch: 'main' };
    if (ex) body.sha = ex.sha;
    const r = await gh('contents/' + p.split('/').map(encodeURIComponent).join('/'), { method: 'PUT', body: JSON.stringify(body) });
    if (!r.ok) { const t = await r.text(); throw new Error('GitHub ' + r.status + ' ' + t.slice(0, 140)); }
    return r.json();
  }
  function etatAdmin() {
    $('#adminConnexion').style.display = JETON ? 'none' : 'block';
    $('#adminOutils').style.display = JETON ? 'block' : 'none';
    afficherCampagnes();
  }
  async function connecter(j) {
    j = (j || '').trim(); if (!j) { toast('Colle d’abord ta clé GitHub'); return false; }
    const avant = JETON; JETON = j;
    try {
      const r = await gh('');
      const d = r.ok ? await r.json() : null;
      if (!d || (d.permissions && !d.permissions.push)) throw new Error(r.status === 401 ? 'clé refusée' : 'cette clé n’a pas le droit d’écrire dans le dépôt (es-tu connecté au compte initiativescoeur ?)');
      try { localStorage.setItem(LS_JETON, j); } catch (e) { }
      toast('Connecté à GitHub ✓'); etatAdmin(); chargerCampagnes(true); majPhoto();
      (window.STUDIO_HOOKS || []).forEach(f => { try { f('connexion'); } catch (e) { console.error(e); } });
      return true;
    } catch (e) { JETON = avant; toast('Connexion impossible : ' + e.message, 5000); return false; }
  }
  $('#connecter').addEventListener('click', async () => { if (await connecter($('#jeton').value)) $('#jeton').value = ''; });
  $('#deconnecter').addEventListener('click', () => { JETON = ''; try { localStorage.removeItem(LS_JETON); } catch (e) { } etatAdmin(); toast('Déconnecté'); });

  /* éditeur d'actualité */
  let enEdition = null;
  const B = { style: 'photo', fond: null, fondSrc: '', fondNouveau: false, zoom: 1, fx: 0.5, fy: 0.5, image: null };
  const champsE = ['id', 'titre', 'sousTitre', 'bouton', 'lien', 'debut', 'fin', 'priorite'];
  function majStyleE() {
    $$('#e-style button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === B.style));
    $('#e-fondOutils').style.display = B.style === 'couleur' ? 'none' : 'flex';
    $('#e-choisirFond').textContent = B.style === 'image' ? 'Choisir mon image…' : (B.fond ? 'Changer de photo…' : 'Choisir la photo de fond…');
    $('#e-zoomBloc').style.display = B.style === 'photo' && B.fond ? 'flex' : 'none';
    $('#e-aide').textContent = B.style === 'photo'
      ? (B.fond ? 'Fais glisser la photo pour la placer, zoome avec le curseur ou la molette.' : 'Choisis une photo : un dégradé sombre est ajouté à gauche pour que le texte reste lisible.')
      : B.style === 'image' ? 'Ton image est utilisée telle quelle (idéalement 920 × 184 px, texte compris).' : 'Fond clair et discret, sans photo.';
    $('#e-canvas').style.cursor = B.style === 'photo' && B.fond ? 'grab' : 'default';
  }
  function editer(id) {
    const c = id ? camps().find(x => x.id === id) : { id: '', titre: '', sousTitre: '', bouton: 'Découvrir', lien: 'https://www.initiatives-coeur.fr', debut: '', fin: '', priorite: 5, active: true, style: 'photo' };
    enEdition = id || null;
    Object.assign(B, { style: c.style || 'couleur', fond: null, fondSrc: '', fondNouveau: false, zoom: 1, fx: 0.5, fy: 0.5, image: null });
    champsE.forEach(k => { $('#e-' + k).value = c[k] == null ? '' : c[k]; });
    $('#e-id').disabled = !!id;
    $('#e-active').checked = c.active !== false; $('#e-forcee').checked = !!c.forcee;
    $('#e-supprimer').style.display = id ? '' : 'none';
    $('#editeur').style.display = 'block';
    if (c.style === 'photo' && c.fond && c.fond.src) {
      Object.assign(B, { zoom: c.fond.zoom || 1, fx: c.fond.fx == null ? 0.5 : c.fond.fx, fy: c.fond.fy == null ? 0.5 : c.fond.fy, fondSrc: c.fond.src });
      chargerImage(c.fond.src + '?v=' + Date.now()).then(img => { if (enEdition === id) { B.fond = img; $('#e-zoomFond').value = B.zoom; majStyleE(); dessiner(); } }).catch(() => { });
    }
    if (c.style === 'image') chargerImage('actu/bannieres/' + id + '.png?v=' + Date.now()).then(img => { if (enEdition === id) { B.image = img; dessiner(); } }).catch(() => { });
    $('#e-zoomFond').value = B.zoom;
    majStyleE(); dessiner();
    $('#editeur').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function valeursE() {
    const c = {};
    champsE.forEach(k => { c[k] = $('#e-' + k).value.trim(); });
    c.id = (c.id || c.titre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    c.priorite = parseInt(c.priorite, 10) || 0;
    c.active = $('#e-active').checked; c.forcee = $('#e-forcee').checked;
    if (!c.forcee) delete c.forcee;
    c.style = B.style;
    return c;
  }
  ['titre', 'sousTitre', 'bouton'].forEach(k => $('#e-' + k).addEventListener('input', dessiner));
  $('#nouvelle').addEventListener('click', () => editer(null));
  $('#e-annuler').addEventListener('click', () => { $('#editeur').style.display = 'none'; });
  $('#e-style').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; B.style = b.dataset.v; majStyleE(); dessiner(); });
  $('#e-choisirFond').addEventListener('click', () => $('#e-fond').click());
  $('#e-fond').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const img = await chargerImage(URL.createObjectURL(f));
      if (B.style === 'image') B.image = img;
      else { B.style = 'photo'; B.fond = preparer(img); B.fondNouveau = true; B.zoom = 1; B.fx = 0.5; B.fy = 0.5; $('#e-zoomFond').value = 1; }
      majStyleE(); dessiner();
    } catch (err) { toast('Image illisible : essaie une photo JPEG ou PNG', 4000); }
  });
  $('#e-zoomFond').addEventListener('input', e => { B.zoom = parseFloat(e.target.value); dessiner(); });
  (function () {
    const cv = $('#e-canvas'); let prec = null;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { if (B.style !== 'photo' || !B.fond) return; cv.setPointerCapture(e.pointerId); prec = [e.clientX, e.clientY]; cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', e => {
      if (!prec) return;
      const k = 920 / cv.clientWidth, g = geoFond();
      B.fx -= (e.clientX - prec[0]) * k / g.dw; B.fy -= (e.clientY - prec[1]) * k / g.dh;
      prec = [e.clientX, e.clientY]; dessiner();
    });
    const fin = () => { prec = null; cv.style.cursor = B.style === 'photo' && B.fond ? 'grab' : 'default'; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { if (B.style !== 'photo' || !B.fond) return; e.preventDefault(); B.zoom = Math.min(4, Math.max(1, B.zoom * Math.exp(-e.deltaY * 0.0025))); $('#e-zoomFond').value = B.zoom; dessiner(); }, { passive: false });
  })();
  function geoFond() {
    const W = 920, H = 184, iw = B.fond.width, ih = B.fond.height;
    const k = Math.max(W / iw, H / ih) * B.zoom, dw = iw * k, dh = ih * k;
    let ox = W / 2 - B.fx * dw, oy = H / 2 - B.fy * dh;
    ox = Math.min(0, Math.max(W - dw, ox)); oy = Math.min(0, Math.max(H - dh, oy));
    B.fx = (W / 2 - ox) / dw; B.fy = (H / 2 - oy) / dh;
    return { ox, oy, dw, dh };
  }

  function coeur(x, cx, cy, s) {
    x.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = 2 * Math.PI * i / 200;
      const px = 16 * Math.pow(Math.sin(t), 3), py = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      i ? x.lineTo(cx + px * s, cy - py * s) : x.moveTo(cx + px * s, cy - py * s);
    }
    x.closePath(); x.fill();
  }
  function dessiner() {
    const cv = $('#e-canvas'), x = cv.getContext('2d'), W = 920, H = 184, A = '#BF0C1C';
    x.clearRect(0, 0, W, H);
    if (B.style === 'image') {
      if (B.image) x.drawImage(B.image, 0, 0, W, H);
      else { x.fillStyle = '#eeeae6'; x.fillRect(0, 0, W, H); x.fillStyle = '#888'; x.font = '500 26px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Choisis ton image (920 × 184 px)', W / 2, H / 2); x.textAlign = 'left'; }
      return;
    }
    const c = { titre: $('#e-titre').value || 'Titre de l’actualité', sousTitre: $('#e-sousTitre').value, bouton: $('#e-bouton').value || 'Découvrir' };
    const photo = B.style === 'photo';
    if (photo) {
      if (B.fond) { const g = geoFond(); x.drawImage(B.fond, g.ox, g.oy, g.dw, g.dh); }
      else { x.fillStyle = '#34404c'; x.fillRect(0, 0, W, H); }
      const g = x.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(10,12,18,.80)'); g.addColorStop(.5, 'rgba(10,12,18,.48)'); g.addColorStop(1, 'rgba(10,12,18,.08)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    } else {
      x.fillStyle = '#F7F3F0'; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(191,12,28,.06)'; coeur(x, W - 120, H / 2, 5.2);
      x.fillStyle = A; x.fillRect(0, 0, 6, H);
    }
    x.fillStyle = A; coeur(x, 46, 92, 1.15);
    x.font = '700 24px "DM Sans", Helvetica, Arial, sans-serif';
    const txt = c.bouton + '  →', tw = x.measureText(txt).width, pw = tw + 44, ph = 52, px1 = W - 40, px0 = px1 - pw, py0 = (H - ph) / 2;
    x.fillStyle = A; x.beginPath(); x.roundRect ? x.roundRect(px0, py0, pw, ph, ph / 2) : x.rect(px0, py0, pw, ph); x.fill();
    x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(txt, px0 + 22, py0 + ph / 2 + 1);
    const maxw = px0 - 82 - 36; let size = 42;
    for (; size > 26; size--) { x.font = `700 ${size}px "DM Sans", Helvetica, Arial, sans-serif`; if (x.measureText(c.titre).width <= maxw) break; }
    x.textBaseline = 'alphabetic'; x.fillStyle = photo ? '#fff' : '#1C1B1D'; x.fillText(c.titre, 82, 88);
    if (c.sousTitre) {
      x.font = '400 24px "DM Sans", Helvetica, Arial, sans-serif'; let s = c.sousTitre;
      while (x.measureText(s).width > maxw && s.length > 10) s = s.slice(0, -2).trim() + '…';
      x.fillStyle = photo ? 'rgba(255,255,255,.9)' : '#5F5F5F'; x.fillText(s, 82, 126);
    }
  }
  if (document.fonts && document.fonts.load) document.fonts.load('700 24px "DM Sans"').then(() => { if ($('#editeur').style.display === 'block') dessiner(); });

  async function publierJour(data, imagesConnues) {
    const cj = SIG.actuDuJour(data); if (!cj) return;
    let b64 = imagesConnues && imagesConnues[cj.id];
    if (!b64) { const f = await lireFichier(DOSSIER + 'actu/bannieres/' + cj.id + '.png'); if (!f) return; b64 = f.content.replace(/\s/g, ''); }
    await ecrireFichier(DOSSIER + 'actu/banniere.png', b64, 'Signature : actualité du jour (' + cj.id + ')');
    await ecrireFichier(DOSSIER + 'actu/actuelle.json', b64utf8(JSON.stringify({ id: cj.id, titre: cj.titre, lien: cj.lien, date: aujourdHui() }, null, 2)), 'Signature : actualité du jour');
    return cj;
  }
  $('#e-enregistrer').addEventListener('click', async () => {
    const c = valeursE();
    if (!c.id || !c.titre || !c.lien) return toast('Il faut au moins un titre et un lien');
    const btn = $('#e-enregistrer'); btn.disabled = true; btn.textContent = 'Publication…';
    try {
      const f = await lireFichier(DOSSIER + 'actu/campagnes.json');
      const data = JSON.parse(utf8b64(f.content));
      if (!enEdition && data.campagnes.some(x => x.id === c.id)) throw new Error('cet identifiant existe déjà');
      const i = data.campagnes.findIndex(x => x.id === (enEdition || c.id));
      if (B.style === 'photo' && B.fond) {
        let src = B.fondSrc;
        if (B.fondNouveau || !src) {
          const t = document.createElement('canvas'), k = Math.min(1, 1840 / B.fond.width);
          t.width = Math.round(B.fond.width * k); t.height = Math.round(B.fond.height * k);
          t.getContext('2d').drawImage(B.fond, 0, 0, t.width, t.height);
          src = 'actu/fonds/' + c.id + '.jpg';
          await ecrireFichier(DOSSIER + src, t.toDataURL('image/jpeg', 0.86).split(',')[1], 'Signature : photo de fond ' + c.id);
        }
        c.fond = { src, zoom: +B.zoom.toFixed(3), fx: +B.fx.toFixed(4), fy: +B.fy.toFixed(4) };
      }
      if (i >= 0) { data.campagnes[i] = Object.assign({}, data.campagnes[i], c); if (!c.fond) delete data.campagnes[i].fond; }
      else data.campagnes.push(c);
      if (c.forcee) data.campagnes.forEach(x => { if (x.id !== c.id) delete x.forcee; });
      const png = $('#e-canvas').toDataURL('image/png').split(',')[1];
      await ecrireFichier(DOSSIER + 'actu/bannieres/' + c.id + '.png', png, 'Signature : bannière ' + c.id);
      await ecrireFichier(DOSSIER + 'actu/campagnes.json', b64utf8(JSON.stringify(data, null, 2) + '\n'), 'Signature : actualité ' + c.id);
      const cj = await publierJour(data, { [c.id]: png });
      camp = data; $('#editeur').style.display = 'none'; afficherCampagnes(); rendu();
      toast('Publié ✓ Actualité du jour : ' + (cj ? cj.titre : '—') + '. En ligne d’ici une minute.', 5000);
    } catch (e) { toast('Échec : ' + e.message, 5000); }
    btn.disabled = false; btn.textContent = 'Publier';
  });
  $('#e-supprimer').addEventListener('click', async () => {
    if (!enEdition) return;
    try {
      const f = await lireFichier(DOSSIER + 'actu/campagnes.json');
      const data = JSON.parse(utf8b64(f.content));
      data.campagnes = data.campagnes.filter(x => x.id !== enEdition);
      await ecrireFichier(DOSSIER + 'actu/campagnes.json', b64utf8(JSON.stringify(data, null, 2) + '\n'), 'Signature : suppression de ' + enEdition);
      await publierJour(data);
      camp = data; $('#editeur').style.display = 'none'; afficherCampagnes(); rendu(); toast('Actualité supprimée');
    } catch (e) { toast('Échec : ' + e.message, 5000); }
  });
  $('#publierJour').addEventListener('click', async () => {
    try {
      const f = await lireFichier(DOSSIER + 'actu/campagnes.json');
      const cj = await publierJour(JSON.parse(utf8b64(f.content)));
      toast('Actualité du jour : ' + (cj ? cj.titre : '—'), 4000);
    } catch (e) { toast('Échec : ' + e.message, 5000); }
  });

  /* ---------- passerelle pour le mode équipe (equipe.js) ---------- */
  window.STUDIO = {
    get etat() { return etat; },
    charger(v) { etat = fusion(DEFAUT, clone(v)); sauver(); remplirChamps(); rendu(); },
    defaut: () => clone(DEFAUT), clone, fusion, toast, rendu, camps,
    get campagnes() { return camp; },
    get jeton() { return JETON; }, connecter, b64utf8, utf8b64, BASE
  };

  /* ---------- démarrage ---------- */
  remplirChamps(); listeVariantes(); etatAdmin(); rendu(); chargerCampagnes(false);
})();
