/* admin/jeux-recus.js — Onglet « Jeux reçus » (idée 8, 10/12/2026) : page jeux-recus.html.
   L'Agence Aulit ajoute les cartes et les lives toute seule après chaque live ; ici Olivier ajoute un avis,
   le meilleur clip, les liens, masque une carte ou ajoute un jeu à la main. Chargé avant admin.js. */
function normalizeJeuxRecus(d) {
  const src = d && typeof d === 'object' && Array.isArray(d.jeux) ? d.jeux : [];
  return {
    jeux: src.filter((j) => j && typeof j === 'object').map((j) => ({
      id: strOr(j.id), nom: strOr(j.nom), steam: Number.isInteger(j.steam) ? String(j.steam) : '',
      instantGaming: strOr(j.instantGaming), image: strOr(j.image), clip: strOr(j.clip), avis: strOr(j.avis), masque: j.masque === true,
      lives: (Array.isArray(j.lives) ? j.lives : []).filter((l) => l && typeof l === 'object').map((l) => ({
        date: strOr(l.date), minutes: Number.isFinite(l.minutes) ? String(l.minutes) : '', vod: strOr(l.vod), t: Number.isInteger(l.t) ? l.t : null,
      })),
    })),
  };
}
const jeuxRecusCol = new Collection('jeux-recus', normalizeJeuxRecus);
function renderJeuxRecusEditor() {
  const jeux = jeuxRecusCol.data.jeux;
  const open = new Set([...document.querySelectorAll('#jeuxRecusEditor details[open]')].map((d) => d.dataset.ri));
  const champ = (ri, f, label, v, ph) => `<div class="field"><label>${label}</label><input type="text" data-ri="${ri}" data-rf="${f}" value="${escapeHtml(v)}" placeholder="${ph}"></div>`;
  document.getElementById('jeuxRecusEditor').innerHTML = jeux.map((j, ri) => `
    <details class="tx-group" data-ri="${ri}" ${open.has(String(ri)) ? 'open' : ''}>
      <summary>${escapeHtml(j.nom || 'Nouveau jeu')}<span class="tx-count">${j.masque ? 'masqué' : j.lives.length + ' live(s)'}</span></summary>
      <div class="tx-body">
        <div class="ap-inline">
          ${champ(ri, 'nom', 'Nom du jeu', j.nom, 'Deep Rock Galactic')}
          ${champ(ri, 'steam', 'Numéro Steam (dans l’adresse store.steampowered.com/app/…)', j.steam, '548430')}
        </div>
        <div class="field"><label>Mon avis (une phrase, facultatif)</label><input type="text" maxlength="200" data-ri="${ri}" data-rf="avis" value="${escapeHtml(j.avis)}"></div>
        ${champ(ri, 'clip', 'Meilleur clip (lien Twitch ou YouTube, montré quand la rediffusion a disparu)', j.clip, 'https://www.twitch.tv/aulit42369/clip/…')}
        ${champ(ri, 'instantGaming', 'Page Instant Gaming du jeu (ton code partenaire est ajouté tout seul)', j.instantGaming, 'https://www.instant-gaming.com/fr/…')}
        <label style="display:flex;gap:8px;align-items:center;margin:8px 0;"><input type="checkbox" data-ri="${ri}" data-rf="masque" ${j.masque ? 'checked' : ''}> Masquer cette carte sur le site</label>
        <div class="field"><label>Lives (date AAAA-MM-JJ et minutes jouées ; la rediffusion est notée par l’agence)</label>
          ${j.lives.map((l, li) => `<div class="ap-inline" style="align-items:end;">
            <input type="text" data-ri="${ri}" data-li="${li}" data-lf="date" value="${escapeHtml(l.date)}" placeholder="2026-12-07" aria-label="Date du live">
            <input type="text" data-ri="${ri}" data-li="${li}" data-lf="minutes" value="${escapeHtml(l.minutes)}" placeholder="minutes" aria-label="Minutes jouées">
            <span class="tx-count">${l.vod ? 'rediffusion ' + escapeHtml(l.vod) : 'sans rediffusion'}</span>
            <button type="button" class="btn btn-secondary danger" data-ract="dellive" data-ri="${ri}" data-li="${li}">Retirer</button></div>`).join('')}
          <button type="button" class="ap-add" data-ract="addlive" data-ri="${ri}">+ Ajouter un live</button>
        </div>
        <div class="form-actions" style="margin-top:14px;"><button type="button" class="btn btn-secondary danger" data-ract="del" data-ri="${ri}">Supprimer ce jeu</button></div>
      </div>
    </details>`).join('') || '<div class="ap-empty">Aucun jeu pour l’instant : l’agence ajoute la carte après le premier live d’un jeu reçu.</div>';
}
(function wireJeuxRecus() {
  const ed = document.getElementById('jeuxRecusEditor');
  ed.addEventListener('input', (e) => {
    const el = e.target, j = jeuxRecusCol.data.jeux[Number(el.dataset.ri)];
    if (!j) return;
    if (el.dataset.lf) j.lives[Number(el.dataset.li)][el.dataset.lf] = el.value;
    else if (el.dataset.rf === 'masque') j.masque = el.checked;
    else if (el.dataset.rf) j[el.dataset.rf] = el.value;
    markDirty('jeux-recus');
  });
  ed.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ract]');
    if (!b) return;
    const ri = Number(b.dataset.ri), j = jeuxRecusCol.data.jeux[ri], act = b.dataset.ract;
    if (act === 'del') { if (!confirm('Supprimer « ' + (j.nom || 'ce jeu') + ' » de la page ?')) return; jeuxRecusCol.data.jeux.splice(ri, 1); }
    else if (act === 'addlive') j.lives.push({ date: new Date().toISOString().slice(0, 10), minutes: '', vod: '', t: null });
    else if (act === 'dellive') j.lives.splice(Number(b.dataset.li), 1);
    renderJeuxRecusEditor();
    const d = ed.querySelector('details[data-ri="' + ri + '"]');
    if (d && act !== 'del') d.open = true;
  });
})();
document.getElementById('addJeuRecuBtn').addEventListener('click', () => {
  jeuxRecusCol.data.jeux.unshift({ id: '', nom: '', steam: '', image: '', instantGaming: '', clip: '', avis: '', masque: false, lives: [{ date: new Date().toISOString().slice(0, 10), minutes: '', vod: '', t: null }] });
  markDirty('jeux-recus');
  renderJeuxRecusEditor();
  const d = document.querySelector('#jeuxRecusEditor details');
  d.open = true;
  d.querySelector('input').focus();
});
async function saveJeuxRecus() {
  const out = [], seen = new Set();
  const lien = (u, re) => { try { const x = new URL(u); return x.protocol === 'https:' && re.test(x.hostname); } catch (e) { return false; } };
  for (const [i, j] of jeuxRecusCol.data.jeux.entries()) {
    const nom = j.nom.trim();
    if (!nom) return showStatus('Jeu n° ' + (i + 1) + ' : le nom est obligatoire.', 'err');
    const steam = j.steam.trim(), ig = j.instantGaming.trim(), clip = j.clip.trim();
    if (steam && !/^\d{1,9}$/.test(steam)) return showStatus('« ' + nom + ' » : le numéro Steam ne contient que des chiffres.', 'err');
    if (ig && !lien(ig, /(^|\.)instant-gaming\.com$/)) return showStatus('« ' + nom + ' » : le lien Instant Gaming doit commencer par https://www.instant-gaming.com/', 'err');
    if (clip && !lien(clip, /(^|\.)(twitch\.tv|youtube\.com|youtu\.be)$/)) return showStatus('« ' + nom + ' » : le meilleur clip doit être un lien https Twitch ou YouTube.', 'err');
    const lives = [];
    for (const l of j.lives) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(l.date.trim())) return showStatus('« ' + nom + ' » : date de live invalide (format AAAA-MM-JJ).', 'err');
      const min = l.minutes.trim() === '' ? 0 : Number(l.minutes);
      if (!Number.isInteger(min) || min < 0) return showStatus('« ' + nom + ' » : les minutes sont un nombre entier.', 'err');
      lives.push({ date: l.date.trim(), minutes: min, ...(l.vod ? { vod: l.vod } : {}), ...(l.t !== null ? { t: l.t } : {}) });
    }
    if (!lives.length) return showStatus('« ' + nom + ' » : il faut au moins un live (ou supprime le jeu).', 'err');
    let id = j.id.trim() || nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'jeu';
    for (let n = 2; seen.has(id); n++) id = id.replace(/-\d+$/, '') + '-' + n;
    seen.add(id);
    out.push({ id, nom, ...(steam ? { steam: Number(steam) } : {}), ...(ig ? { instantGaming: ig } : {}), ...(j.image && steam ? { image: j.image } : {}), ...(clip ? { clip } : {}),
      ...(j.avis.trim() ? { avis: j.avis.trim().slice(0, 200) } : {}), ...(j.masque ? { masque: true } : {}), lives });
  }
  showStatus('Enregistrement...', 'pending');
  try {
    await jeuxRecusCol.save({ jeux: out }, 'Mise à jour des jeux reçus');
    renderJeuxRecusEditor();
    showStatus('Jeux reçus enregistrés. La page « Jeux testés » est à jour dans la minute qui suit.', 'ok');
  } catch (err) {
    showStatus('Échec : ' + err.message, 'err');
  }
}
document.getElementById('saveJeuxRecusBtn').addEventListener('click', saveJeuxRecus);
