/* Page « Jeux reçus et testés » (idée 8, maquette validée le 09/12/2026).
   data/jeux-recus.json : { schemaVersion, jeux: [{ id, nom, steam?, instantGaming?, avis?, clip?, masque?,
   lives: [{ date: 'AAAA-MM-JJ', minutes, vod?, t? }] }] }. Rempli par l'Agence Aulit après chaque live
   (site-jeux-recus.js), complété dans l'admin (onglet « Jeux reçus »). */
(function () {
  const liste = document.getElementById('jrListe');
  if (!liste) return;
  const CODE_IG = 'gamer-13b7842'; // code partenaire Instant Gaming d'Aulit42369 (le même que la commande !instantgaming)
  const JOURS_VOD = 14; // une rediffusion Twitch d'affilié est gardée 14 jours ; ensuite la carte montre le meilleur clip
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const okDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
  const dateFr = (d) => { const [a, m, j] = d.split('-').map(Number); return (j === 1 ? '1er' : j) + ' ' + MOIS_COURT[m - 1] + ' ' + a; };
  const dureeFr = (min) => { const h = Math.floor(min / 60), m = min % 60; return h ? h + ' h ' + String(m).padStart(2, '0') : m + ' min'; };
  const tTwitch = (s) => Math.floor(s / 3600) + 'h' + Math.floor((s % 3600) / 60) + 'm' + (s % 60) + 's';

  function lienHttps(u, hotes) {
    try {
      const x = new URL(String(u || ''));
      return x.protocol === 'https:' && hotes.test(x.hostname) ? x : null;
    } catch (e) { return null; }
  }
  function lienIg(u) {
    const x = lienHttps(u, /(^|\.)instant-gaming\.com$/);
    if (!x) return '';
    x.searchParams.set('igr', CODE_IG);
    return x.href;
  }
  const lienClip = (u) => { const x = lienHttps(u, /(^|\.)(twitch\.tv|youtube\.com|youtu\.be)$/); return x ? x.href : ''; };

  // Bouton principal : la rediffusion du dernier live tant qu'elle existe, sinon le meilleur clip, sinon rien.
  function action(j, aujourdHui) {
    const avecVod = j.lives.filter((l) => /^\d+$/.test(String(l.vod || ''))).at(-1);
    if (avecVod && (aujourdHui - Date.parse(avecVod.date)) / 86400000 <= JOURS_VOD) {
      const t = Number.isInteger(avecVod.t) && avecVod.t > 0 ? '?t=' + tTwitch(avecVod.t) : '';
      return { href: 'https://www.twitch.tv/videos/' + avecVod.vod + t, texte: 'Revoir le live' };
    }
    const clip = lienClip(j.clip);
    return clip ? { href: clip, texte: 'Voir le meilleur clip' } : null;
  }

  function carte(j, aujourdHui) {
    const steam = Number.isInteger(j.steam) && j.steam > 0 ? j.steam : 0;
    const ig = lienIg(j.instantGaming);
    const a = action(j, aujourdHui);
    const minutes = j.lives.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const quand = ['<time datetime="' + j.debut + '">' + dateFr(j.debut) + '</time>'];
    if (minutes) quand.push('<span aria-hidden="true">·</span><span class="duree">' + dureeFr(minutes) + ' de jeu</span>');
    if (j.lives.length > 1) quand.push('<span aria-hidden="true">·</span><span>' + j.lives.length + ' lives</span>');
    // visuel Steam : adresse donnée par Steam (les jeux récents ont une adresse avec empreinte), sinon l'adresse classique
    const src = lienHttps(j.image, /(^|[.])steamstatic[.]com$/)?.href
      || (steam ? 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' + steam + '/header.jpg' : '');
    const image = src
      ? '<img src="' + escapeHtml(src) + '" width="460" height="215" alt="' + escapeHtml(j.nom) + ', visuel du jeu" loading="lazy">'
      : '<div class="jr-sans-image" aria-hidden="true">' + escapeHtml(j.nom) + '</div>';
    return '<li><article class="card jr-fiche">' + image + '<div>'
      + '<p class="jr-quand">' + quand.join('') + '<span class="etiquette jr-cle">Clé offerte par l’éditeur</span></p>'
      + '<h3>' + escapeHtml(j.nom) + '</h3>'
      + (j.avis ? '<blockquote class="jr-avis">' + escapeHtml(j.avis) + '<cite>Mon avis</cite></blockquote>' : '')
      + '<div class="jr-actions">'
      + (a ? '<a class="btn btn-secondary" href="' + escapeHtml(a.href) + '" target="_blank" rel="noopener">' + a.texte + '</a>' : '')
      + (steam ? '<a class="lien-action" href="https://store.steampowered.com/app/' + steam + '/" target="_blank" rel="noopener">Steam →</a>' : '')
      + (ig ? '<a class="lien-action" href="' + escapeHtml(ig) + '" target="_blank" rel="noopener sponsored">Instant Gaming →</a>' : '')
      + '</div></div></article></li>';
  }

  // Pur : fiches visibles, triées du plus récent au plus ancien et rangées par mois.
  function parMois(donnees) {
    const jeux = (donnees && Array.isArray(donnees.jeux) ? donnees.jeux : [])
      .filter((j) => j && typeof j.nom === 'string' && j.nom.trim() && !j.masque && Array.isArray(j.lives))
      .map((j) => ({ ...j, lives: j.lives.filter((l) => l && okDate(l.date)).sort((x, y) => x.date.localeCompare(y.date)) }))
      .filter((j) => j.lives.length)
      .map((j) => ({ ...j, debut: j.lives[0].date }))
      .sort((x, y) => y.debut.localeCompare(x.debut));
    const mois = [];
    for (const j of jeux) {
      const cle = j.debut.slice(0, 7);
      if (mois.at(-1)?.cle !== cle) mois.push({ cle, jeux: [] });
      mois.at(-1).jeux.push(j);
    }
    return mois;
  }
  window.jeuxRecusParMois = parMois; // pour les tests

  loadJson('data/jeux-recus.json', null).then((d) => {
    const mois = parMois(d);
    const aujourdHui = Date.now();
    liste.innerHTML = mois.length
      ? mois.map((m) => '<div class="jr-mois"><h2>' + MOIS[Number(m.cle.slice(5)) - 1].replace(/^./, (c) => c.toUpperCase())
        + ' <small>' + m.cle.slice(0, 4) + '</small></h2><ol class="jr-liste" reversed>'
        + m.jeux.map((j) => carte(j, aujourdHui)).join('') + '</ol></div>').join('')
      : '<p class="card" style="padding:24px;">Les premières cartes arrivent après le prochain live d’un jeu reçu.</p>';
    // visuel introuvable : le nom du jeu à la place (pas d'attribut onerror, interdit par la CSP)
    liste.querySelectorAll('.jr-fiche img').forEach((img) => img.addEventListener('error', () => {
      const d = document.createElement('div');
      d.className = 'jr-sans-image'; d.setAttribute('aria-hidden', 'true'); d.textContent = img.alt.replace(/, visuel du jeu$/, '');
      img.replaceWith(d);
    }, { once: true }));
  });
})();
