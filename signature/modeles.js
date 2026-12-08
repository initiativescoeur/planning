/* Studio signature Initiatives-Cœur — génération des signatures (HTML compatible e-mail).
   Règles : tableaux, styles en ligne, images hébergées en ligne, texte réel, liens tel:/mailto:. */
(function (global) {
  'use strict';

  const BASE = 'https://initiativescoeur.github.io/planning/signature/';
  const LOGO = { src: BASE + 'img/logo-initiatives-coeur.png', w: 324, h: 123 };

  const TAILLES = {
    s: { nom: 14, txt: 12, lab: 11, ic: 18, logo: 136, photo: 76, cic: 13, gap: 12 },
    m: { nom: 16, txt: 13, lab: 12, ic: 22, logo: 162, photo: 88, cic: 14, gap: 16 },
    l: { nom: 18, txt: 14, lab: 13, ic: 24, logo: 180, photo: 100, cic: 15, gap: 18 }
  };

  const RESEAUX = [
    { k: 'facebook', n: 'Facebook' }, { k: 'instagram', n: 'Instagram' }, { k: 'linkedin', n: 'LinkedIn' },
    { k: 'youtube', n: 'YouTube' }, { k: 'tiktok', n: 'TikTok' }, { k: 'threads', n: 'Threads' }, { k: 'x', n: 'X' }
  ];

  const MODELES = [
    { id: 'classique', nom: 'Classique', desc: 'Logo à gauche, coordonnées à droite. La signature actuelle.' },
    { id: 'portrait', nom: 'Portrait', desc: 'Ta photo en rond, le logo en dessous. Plus humain.' },
    { id: 'centree', nom: 'Centrée', desc: 'Tout empilé et centré. Idéal sur téléphone.' },
    { id: 'bandeau', nom: 'Bandeau', desc: 'Nom et titre sur une ligne, coordonnées en ligne. Large et sobre.' },
    { id: 'compacte', nom: 'Compacte', desc: 'Trois lignes pour les réponses et les échanges rapides.' },
    { id: 'texte', nom: 'Texte seul', desc: 'Aucune image : passe partout, même en texte brut.' },
    { id: 'telephone', nom: 'iPhone', desc: 'Simple, sans tableau, avec une bannière qui change à distance.' }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function attr(s) { return esc(s); }

  function telHref(num) {
    let d = String(num || '').replace(/[^\d+]/g, '');
    if (/^0\d{9}$/.test(d)) d = '+33' + d.slice(1);
    if (/^00/.test(d)) d = '+' + d.slice(2);
    return 'tel:' + d;
  }
  function urlHref(u) {
    u = String(u || '').trim();
    if (!u) return '';
    return /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^\/+/, '');
  }
  function mapsHref(a) {
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(String(a || '').replace(/\s*·\s*/g, ', '));
  }
  function nbsp(s) { return esc(s).replace(/ /g, '&nbsp;'); }

  /* ---------- briques communes ---------- */
  function ctx(s, opts) {
    const dark = !!(opts && opts.dark);
    const t = TAILLES[s.style.taille] || TAILLES.m;
    return {
      s, t, dark,
      F: s.style.police || 'Helvetica,Arial,sans-serif',
      A: s.style.accent || '#BF0C1C',
      INK: dark ? '#EDEDED' : (s.style.encre || '#1C1B1D'),
      GREY: dark ? '#B8B8B8' : '#5F5F5F',
      LIGHT: dark ? '#9A9A9A' : '#8A8A8A',
      base: (opts && opts.base) || BASE,
      personne: (opts && opts.personne) || null
    };
  }

  function contacts(c) {
    const p = c.s.profil, rows = [];
    if (p.mobile) rows.push({ k: 'tel', lab: 'Mobile', ini: 'M.', val: p.mobile, href: telHref(p.mobile), nb: true });
    if (p.fixe) rows.push({ k: 'fixe', lab: 'Tél.', ini: 'T.', val: p.fixe, href: telHref(p.fixe), nb: true });
    if (p.email) rows.push({ k: 'mail', lab: 'E-mail', ini: 'E.', val: p.email, href: 'mailto:' + p.email.trim() });
    if (p.site) rows.push({ k: 'web', lab: 'Site', ini: 'W.', val: p.site, href: urlHref(p.siteUrl || p.site) });
    if (p.adresse) rows.push({ k: 'lieu', lab: p.libelleAdresse || 'Base', ini: 'A.', val: p.adresse, href: mapsHref(p.adresse) });
    return rows;
  }

  function lien(c, href, html, extra) {
    return `<a href="${attr(href)}" style="color:${c.INK};text-decoration:none;${extra || ''}">${html}</a>`;
  }

  function labelCell(c, r) {
    const mode = c.s.style.libelles;
    if (mode === 'aucun') return '';
    if (mode === 'pictos') {
      const col = c.s.style.pictos === 'gris' ? 'gris' : (c.s.style.pictos === 'noir' ? 'noir' : 'rouge');
      return `<td width="${c.t.cic + 8}" valign="top" style="width:${c.t.cic + 8}px;padding:${Math.max(1, Math.round((c.t.txt * 1.4 - c.t.cic) / 2))}px 8px 3px 0;">` +
        `<img src="${c.base}img/c/${col}-${r.k}.png" width="${c.t.cic}" height="${c.t.cic}" alt="${attr(r.lab)}" style="display:block;border:0;width:${c.t.cic}px;height:${c.t.cic}px;"></td>`;
    }
    const txt = mode === 'initiales' ? r.ini : r.lab;
    const w = mode === 'initiales' ? 26 : 58;
    return `<td width="${w}" valign="top" style="width:${w - 10}px;padding:0 10px 3px 0;font-family:${c.F};font-size:${c.t.lab}px;line-height:${Math.round(c.t.txt * 1.4)}px;font-weight:bold;color:${c.A};white-space:nowrap;">${esc(txt)}</td>`;
  }

  function contactTable(c) {
    const rows = contacts(c);
    if (!rows.length) return '';
    return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;">` +
      rows.map(r => `<tr>${labelCell(c, r)}<td valign="top" style="padding:0 0 3px 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.4)}px;color:${c.INK};white-space:nowrap;">${lien(c, r.href, r.nb ? nbsp(r.val) : esc(r.val))}</td></tr>`).join('') +
      `</table>`;
  }

  function contactInline(c, sep, keys) {
    const rows = contacts(c).filter(r => !keys || keys.includes(r.k));
    return rows.map(r => lien(c, r.href, r.nb ? nbsp(r.val) : esc(r.val))).join(`<span style="color:${c.A};">&nbsp;${sep}&nbsp;</span>`);
  }

  function socials(c, align) {
    const on = RESEAUX.filter(r => c.s.reseaux[r.k] && c.s.reseaux[r.k].on && c.s.reseaux[r.k].url);
    if (!on.length) return '';
    const col = c.s.style.pictos || 'rouge';
    const cells = on.map(r => `<td style="padding:0 7px 0 0;"><a href="${attr(urlHref(c.s.reseaux[r.k].url))}" title="${r.n}" style="text-decoration:none;">` +
      `<img src="${c.base}img/r/${col}-${r.k}.png" width="${c.t.ic}" height="${c.t.ic}" alt="${r.n}" style="display:block;border:0;outline:none;width:${c.t.ic}px;height:${c.t.ic}px;"></a></td>`).join('');
    return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" ${align === 'center' ? 'align="center" ' : ''}style="border-collapse:collapse;${align === 'center' ? 'margin:0 auto;' : ''}"><tr>${cells}</tr></table>`;
  }

  function logo(c, w) {
    w = w || c.t.logo;
    const h = Math.round(w * LOGO.h / LOGO.w);
    return `<a href="${attr(urlHref(c.s.profil.siteUrl || c.s.profil.site || 'https://www.initiatives-coeur.fr'))}" style="text-decoration:none;">` +
      `<img src="${LOGO.src}" width="${w}" height="${h}" alt="Initiatives-C&oelig;ur" style="display:block;border:0;outline:none;width:${w}px;height:${h}px;"></a>`;
  }

  function photo(c, size) {
    const src = c.s.profil.photo;
    if (!src) return '';
    return `<img src="${attr(src)}" width="${size}" height="${size}" alt="${attr(c.s.profil.nom)}" style="display:block;border:0;outline:none;width:${size}px;height:${size}px;border-radius:50%;">`;
  }

  function nomTitre(c, align) {
    const p = c.s.profil;
    const a = align ? `text-align:${align};` : '';
    let h = `<tr><td style="${a}font-family:${c.F};font-size:${c.t.nom}px;line-height:${Math.round(c.t.nom * 1.3)}px;font-weight:bold;color:${c.INK};">${esc(p.nom)}</td></tr>`;
    if (p.titre) h += `<tr><td style="${a}padding:0 0 ${p.entite && c.s.style.afficherEntite ? 0 : 9}px 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.4)}px;color:${c.GREY};">${esc(p.titre)}</td></tr>`;
    if (p.entite && c.s.style.afficherEntite) h += `<tr><td style="${a}padding:0 0 9px 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.4)}px;font-weight:bold;color:${c.A};">${esc(p.entite)}</td></tr>`;
    return h;
  }

  function accroche(c, align) {
    const a = c.s.accroche;
    if (!a || !a.on || !a.texte) return '';
    return `<tr><td colspan="3" style="padding:12px 0 0 0;${align ? 'text-align:' + align + ';' : ''}font-family:${c.F};font-size:${Math.max(11, c.t.txt - 1)}px;line-height:16px;font-style:italic;color:${c.A};">&#10084;&#65038;&nbsp;${esc(a.texte)}</td></tr>`;
  }

  function bouton(c, align) {
    const b = c.s.bouton;
    if (!b || !b.on || !b.texte || !b.url) return '';
    return `<tr><td colspan="3" style="padding:12px 0 0 0;">` +
      `<table cellpadding="0" cellspacing="0" border="0" role="presentation" ${align === 'center' ? 'align="center" ' : ''}style="border-collapse:separate;${align === 'center' ? 'margin:0 auto;' : ''}"><tr>` +
      `<td bgcolor="${c.A}" style="background-color:${c.A};border-radius:6px;mso-padding-alt:7px 14px;">` +
      `<a href="${attr(urlHref(b.url))}" style="display:inline-block;padding:7px 14px;font-family:${c.F};font-size:${Math.max(11, c.t.txt - 1)}px;line-height:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${esc(b.texte)}&nbsp;&rarr;</a>` +
      `</td></tr></table></td></tr>`;
  }

  /* Où pointe la bannière.
     - personne connue (mode équipe) : image et lien « vivants » propres à la personne (live/<id>.png et .html),
       remplacés à chaque publication et chaque matin : la bannière change même dans un mail déjà envoyé ;
     - sinon : bannière du jour commune (actu/) ou bannière d'une actualité précise. */
  function sourceBanniere(c, campagnes, toujours) {
    const a = c.s.actu || {};
    const aucune = !a.mode || a.mode === 'aucune';
    if (c.personne) {
      if (aucune && !toujours) return null;
      return { src: c.base + 'live/' + c.personne + '.png', href: c.base + 'live/' + c.personne + '.html', alt: "L'actualité d'Initiatives-Cœur" };
    }
    if (aucune) return null;
    if (a.mode === 'auto') return { src: c.base + 'actu/banniere.png', href: c.base + 'actu/', alt: "L'actualité d'Initiatives-Cœur" };
    const camp = (campagnes || []).find(x => x.id === a.id);
    if (!camp) return null;
    return { src: c.base + 'actu/bannieres/' + camp.id + '.png', href: urlHref(camp.lien), alt: camp.titre };
  }

  function banniere(c, campagnes, align) {
    const b = sourceBanniere(c, campagnes, false);
    if (!b) return '';
    const a = c.s.actu || {};
    const w = parseInt(a.largeur, 10) || 420, h = Math.round(w * 184 / 920);
    return `<tr><td colspan="3" style="padding:14px 0 0 0;${align === 'center' ? 'text-align:center;' : ''}">` +
      `<a href="${attr(b.href)}" style="text-decoration:none;"><img src="${attr(b.src)}" width="${w}" height="${h}" alt="${attr(b.alt)}" style="display:${align === 'center' ? 'inline-block' : 'block'};border:0;outline:none;width:${w}px;max-width:100%;height:auto;border-radius:8px;"></a></td></tr>`;
  }

  function mentions(c) {
    const m = c.s.mentions || {};
    let h = '';
    if (m.eco) h += `<tr><td colspan="3" style="padding:12px 0 0 0;font-family:${c.F};font-size:10px;line-height:14px;color:${c.LIGHT};">&#127807;&nbsp;Pensez &agrave; l'environnement avant d'imprimer ce message.</td></tr>`;
    if (m.legal) h += `<tr><td colspan="3" style="padding:${m.eco ? 4 : 12}px 0 0 0;font-family:${c.F};font-size:10px;line-height:14px;color:${c.LIGHT};">${esc(m.legal)}</td></tr>`;
    return h;
  }

  function extras(c, campagnes, align) {
    return bouton(c, align) + banniere(c, campagnes, align) + accroche(c, align) + mentions(c);
  }

  const T = `cellpadding="0" cellspacing="0" border="0" role="presentation"`;

  /* ---------- modèles ---------- */
  const RENDU = {
    classique(c, camps) {
      const left = c.s.style.logo !== false
        ? `<td valign="top" style="padding:3px ${c.t.gap}px 0 0;">${logo(c)}</td>` : '';
      return `<table ${T} style="border-collapse:collapse;font-family:${c.F};color:${c.INK};"><tr>${left}` +
        `<td valign="top" style="${left ? `border-left:2px solid ${c.A};padding:0 0 0 ${c.t.gap}px;` : ''}">` +
        `<table ${T} style="border-collapse:collapse;">${nomTitre(c)}<tr><td>${contactTable(c)}</td></tr>` +
        (socials(c) ? `<tr><td style="padding:8px 0 0 0;">${socials(c)}</td></tr>` : '') +
        `</table></td></tr>${extras(c, camps)}</table>`;
    },
    portrait(c, camps) {
      const ph = photo(c, c.t.photo) || logo(c, c.t.photo + 20);
      const bas = c.s.style.logo !== false && c.s.profil.photo
        ? `<tr><td colspan="3" style="padding:14px 0 0 0;">${logo(c, Math.round(c.t.logo * 0.72))}</td></tr>` : '';
      return `<table ${T} style="border-collapse:collapse;font-family:${c.F};color:${c.INK};"><tr>` +
        `<td valign="top" style="padding:2px ${c.t.gap}px 0 0;">${ph}</td>` +
        `<td valign="top" style="border-left:2px solid ${c.A};padding:0 0 0 ${c.t.gap}px;">` +
        `<table ${T} style="border-collapse:collapse;">${nomTitre(c)}<tr><td>${contactTable(c)}</td></tr>` +
        (socials(c) ? `<tr><td style="padding:8px 0 0 0;">${socials(c)}</td></tr>` : '') +
        `</table></td></tr>${bas}${extras(c, camps)}</table>`;
    },
    centree(c, camps) {
      const top = c.s.profil.photo
        ? `<tr><td align="center" style="padding:0 0 10px 0;"><table ${T} align="center" style="margin:0 auto;"><tr><td>${photo(c, c.t.photo)}</td></tr></table></td></tr>`
        : (c.s.style.logo !== false ? `<tr><td align="center" style="padding:0 0 12px 0;"><table ${T} align="center" style="margin:0 auto;"><tr><td>${logo(c)}</td></tr></table></td></tr>` : '');
      const p = c.s.profil;
      const ligne1 = contactInline(c, '·', ['tel', 'fixe', 'mail']);
      const ligne2 = contactInline(c, '·', ['web', 'lieu']);
      const logoBas = c.s.profil.photo && c.s.style.logo !== false
        ? `<tr><td align="center" style="padding:12px 0 0 0;"><table ${T} align="center" style="margin:0 auto;"><tr><td>${logo(c, Math.round(c.t.logo * 0.72))}</td></tr></table></td></tr>` : '';
      return `<table ${T} style="border-collapse:collapse;font-family:${c.F};color:${c.INK};"><tr><td align="center" style="text-align:center;">` +
        `<table ${T} style="border-collapse:collapse;margin:0 auto;" align="center">${top}${nomTitre(c, 'center')}` +
        `<tr><td align="center" style="padding:0 0 4px 0;border-top:2px solid ${c.A};"></td></tr>` +
        (ligne1 ? `<tr><td align="center" style="padding:6px 0 2px 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.5)}px;color:${c.INK};">${ligne1}</td></tr>` : '') +
        (ligne2 ? `<tr><td align="center" style="padding:0 0 2px 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.5)}px;color:${c.INK};">${ligne2}</td></tr>` : '') +
        (socials(c) ? `<tr><td align="center" style="padding:10px 0 0 0;">${socials(c, 'center')}</td></tr>` : '') +
        logoBas + `</table></td></tr>${extras(c, camps, 'center')}</table>`;
    },
    bandeau(c, camps) {
      const p = c.s.profil;
      const head = `<span style="font-family:${c.F};font-size:${c.t.nom}px;font-weight:bold;color:${c.INK};">${esc(p.nom)}</span>` +
        (p.titre ? `<span style="font-family:${c.F};font-size:${c.t.txt}px;color:${c.A};">&nbsp;&nbsp;|&nbsp;&nbsp;</span><span style="font-family:${c.F};font-size:${c.t.txt}px;color:${c.GREY};">${esc(p.titre)}</span>` : '');
      const l1 = contactInline(c, '·', ['tel', 'fixe', 'mail', 'web']);
      const l2 = contactInline(c, '·', ['lieu']);
      return `<table ${T} style="border-collapse:collapse;font-family:${c.F};color:${c.INK};">` +
        `<tr><td colspan="3" style="padding:0 0 7px 0;line-height:${Math.round(c.t.nom * 1.3)}px;">${head}</td></tr>` +
        `<tr><td colspan="3" style="border-top:2px solid ${c.A};padding:8px 0 0 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.5)}px;color:${c.INK};">${l1}${l2 ? '<br>' + l2 : ''}</td></tr>` +
        `<tr><td colspan="3" style="padding:12px 0 0 0;"><table ${T} style="border-collapse:collapse;"><tr>` +
        (c.s.style.logo !== false ? `<td valign="middle" style="padding:0 18px 0 0;">${logo(c, Math.round(c.t.logo * 0.8))}</td>` : '') +
        (socials(c) ? `<td valign="middle">${socials(c)}</td>` : '') +
        `</tr></table></td></tr>${extras(c, camps)}</table>`;
    },
    compacte(c, camps) {
      const p = c.s.profil;
      const l1 = contactInline(c, '·', ['tel', 'mail']);
      return `<table ${T} style="border-collapse:collapse;font-family:${c.F};color:${c.INK};">` +
        `<tr><td style="font-family:${c.F};font-size:${c.t.txt + 1}px;line-height:${Math.round(c.t.txt * 1.5)}px;color:${c.INK};"><b>${esc(p.nom)}</b>${p.titre ? `<span style="color:${c.GREY};">&nbsp;&middot;&nbsp;${esc(p.titre)}</span>` : ''}</td></tr>` +
        (l1 ? `<tr><td style="font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.5)}px;color:${c.INK};">${l1}</td></tr>` : '') +
        `<tr><td style="font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.5)}px;font-weight:bold;color:${c.A};">${lien(c, urlHref(p.siteUrl || p.site || 'https://www.initiatives-coeur.fr'), `<span style="color:${c.A};">&#10084;&#65038;&nbsp;${esc(p.entite || 'Initiatives-Cœur')}</span>`)}</td></tr>` +
        `${extras(c, camps)}</table>`;
    },
    texte(c, camps) {
      const p = c.s.profil;
      const rows = contacts(c).map(r => `<tr><td style="font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.5)}px;color:${c.INK};"><span style="color:${c.A};font-weight:bold;">${esc(r.lab)}</span>&nbsp;&nbsp;${lien(c, r.href, r.nb ? nbsp(r.val) : esc(r.val))}</td></tr>`).join('');
      const res = RESEAUX.filter(r => c.s.reseaux[r.k] && c.s.reseaux[r.k].on && c.s.reseaux[r.k].url)
        .map(r => lien(c, urlHref(c.s.reseaux[r.k].url), esc(r.n), `color:${c.A};`)).join(`<span style="color:${c.LIGHT};">&nbsp;&middot;&nbsp;</span>`);
      return `<table ${T} style="border-collapse:collapse;font-family:${c.F};color:${c.INK};">` +
        `<tr><td style="font-family:${c.F};font-size:${c.t.nom}px;line-height:${Math.round(c.t.nom * 1.3)}px;font-weight:bold;color:${c.INK};">${esc(p.nom)}</td></tr>` +
        (p.titre ? `<tr><td style="font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.4)}px;color:${c.GREY};">${esc(p.titre)}</td></tr>` : '') +
        `<tr><td style="padding:0 0 6px 0;font-family:${c.F};font-size:${c.t.txt}px;line-height:${Math.round(c.t.txt * 1.4)}px;font-weight:bold;color:${c.A};">${esc(p.entite || 'Initiatives-Cœur')}</td></tr>` +
        rows + (res ? `<tr><td style="padding:6px 0 0 0;font-family:${c.F};font-size:${c.t.txt - 1}px;line-height:18px;">${res}</td></tr>` : '') +
        `${extras(c, camps)}</table>`;
    }
  };

  RENDU.telephone = function (c, camps) {
    const p = c.s.profil, lh = Math.round(c.t.txt * 1.5);
    const lignes = [contactInline(c, '·', ['tel', 'fixe']), contactInline(c, '·', ['mail']), contactInline(c, '·', ['web'])].filter(Boolean);
    let h = `<div style="font-family:${c.F};font-size:${c.t.txt}px;line-height:${lh}px;color:${c.INK};">`;
    h += `<div style="font-size:${c.t.nom}px;line-height:${Math.round(c.t.nom * 1.3)}px;font-weight:bold;color:${c.INK};">${esc(p.nom)}</div>`;
    if (p.titre) h += `<div style="color:${c.GREY};">${esc(p.titre)}</div>`;
    if (lignes.length) h += `<div style="padding-top:6px;">${lignes.join('<br>')}</div>`;
    if (c.s.style.logo !== false) h += `<div style="padding-top:10px;">${logo(c, 116)}</div>`;
    const b = sourceBanniere(c, camps, true);
    if (b) h += `<div style="padding-top:10px;"><a href="${attr(b.href)}" style="text-decoration:none;"><img src="${attr(b.src)}" width="300" height="60" alt="${attr(b.alt)}" style="display:block;border:0;outline:none;width:300px;max-width:100%;height:auto;border-radius:6px;"></a></div>`;
    else if (c.s.accroche && c.s.accroche.on && c.s.accroche.texte) h += `<div style="padding-top:8px;font-size:${Math.max(11, c.t.txt - 1)}px;font-style:italic;color:${c.A};">&#10084;&#65038;&nbsp;${esc(c.s.accroche.texte)}</div>`;
    return h + '</div>';
  };

  function rendre(s, campagnes, opts) {
    const c = ctx(s, opts);
    const f = RENDU[s.modele] || RENDU.classique;
    return f(c, campagnes || []);
  }

  /* Choix de l'actualité du jour (même règle que actu/choisir.py). */
  function actuDuJour(data, jour) {
    if (!data || !data.campagnes) return null;
    const t = jour || new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
    const ok = x => x.active && (!x.debut || x.debut <= t) && (!x.fin || t <= x.fin);
    const best = a => a.slice().sort((x, y) => (y.priorite || 0) - (x.priorite || 0))[0];
    return best(data.campagnes.filter(x => x.forcee && ok(x))) ||
      best(data.campagnes.filter(x => ok(x) && (x.debut || x.fin))) ||
      data.campagnes.find(x => x.id === data.defaut) || data.campagnes[0];
  }

  global.SIG = { BASE, LOGO, MODELES, RESEAUX, TAILLES, rendre, actuDuJour, telHref, urlHref, esc };
})(window);
