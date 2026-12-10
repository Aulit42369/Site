/* Page « Soirées customs » (idée 45, maquette validée le 10/12/2026).
   Classement de la saison lu chez le BOT Aulit (GET /customs/classement, public : pseudos Discord et points
   seulement) ; rien dans data/. Le bot tient les soirées, la Régie les pilote. */
(function () {
  const $ = (id) => document.getElementById(id);
  const table = $('cuTable');
  if (!table) return;
  const ADRESSE = 'https://bot.aulit42369.fr/customs/classement';

  function tableau(lignes, avecJeux) {
    return '<table class="cu-table"><thead><tr><th scope="col" class="g">#</th><th scope="col" class="g">Joueur</th>'
      + (avecJeux ? '<th scope="col" class="g jeux">Jeux joués</th>' : '')
      + '<th scope="col">Soirées</th><th scope="col">Victoires</th><th scope="col">Points</th></tr></thead><tbody>'
      + lignes.map((l, i) => '<tr' + (i < 3 ? ' class="p' + (i + 1) + '"' : '') + '><td class="g rang">' + (i + 1) + '</td><td class="g nom">' + escapeHtml(l.nom) + '</td>'
        + (avecJeux ? '<td class="g jeux">' + escapeHtml((l.jeux || []).join(' · ')) + '</td>' : '')
        + '<td>' + Number(l.soirees) + '</td><td>' + Number(l.victoires) + '</td><td class="pts">' + Number(l.points) + '</td></tr>').join('')
      + '</tbody></table>';
  }

  function afficher(d) {
    $('cuSaison').textContent = 'Saison ' + d.saison.titre + ' · ' + d.saison.de + ' → ' + d.saison.a;
    const choisir = (court) => {
      const jeu = d.jeux.find((j) => j.court === court);
      table.innerHTML = tableau(jeu ? jeu.lignes : d.lignes, !jeu);
      $('cuOnglets').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.jeu === (jeu ? court : ''))));
    };
    if (d.lignes.length) {
      $('cuOnglets').innerHTML = [{ court: '', nom: 'Tous les jeux' }, ...d.jeux]
        .map((j) => '<button type="button" data-jeu="' + escapeHtml(j.court) + '">' + escapeHtml(j.nom) + '</button>').join('');
      $('cuOnglets').hidden = false;
      $('cuOnglets').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choisir(b.dataset.jeu); });
      choisir('');
    } else {
      table.innerHTML = '<p class="cu-vide">Personne au classement pour l’instant : les premiers points tombent à la prochaine soirée.</p>';
    }
    const p = d.prochaine;
    if (p) {
      if (p.quand) {
        const quand = new Date(p.quand);
        const opt = (o) => quand.toLocaleString('fr-FR', { timeZone: 'Europe/Paris', ...o });
        $('cuQuand').textContent = opt({ weekday: 'short', day: '2-digit', month: '2-digit' }) + ' · ' + opt({ hour: '2-digit', minute: '2-digit' });
      } else $('cuQuand').textContent = 'Date à venir';
      $('cuQuoi').textContent = p.jeu + ' · ' + p.format + ' · ' + p.inscrits + (p.inscrits > 1 ? ' inscrits' : ' inscrit');
    }
    $('cuArchives').innerHTML = d.archives.filter((a) => a.lignes.length)
      .map((a) => '<details class="card"><summary>Saison ' + escapeHtml(a.saison) + ' : les 10 premiers</summary>' + tableau(a.lignes, false) + '</details>').join('');
  }

  fetch(ADRESSE, { signal: AbortSignal.timeout(8000) })
    .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(afficher)
    .catch(() => { table.innerHTML = '<p class="cu-vide">Le classement ne répond pas pour le moment. Réessaie dans quelques minutes.</p>'; });
})();
