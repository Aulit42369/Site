/* Tuiles des Coulisses (08/12/2026) : chaque projet est replié (sur-titre + titre, en CSS dès le premier affichage) ;
   un bouton étiré sur toute la tuile le déplie en entier, sur toute la largeur de sa rubrique. */
function brancherTuile(block) {
  if (block.querySelector('.cc-plus')) return;
  const nom = ((block.querySelector('.project-eyebrow') || block.querySelector('h3') || {}).textContent || '').replace(/^\s*\/\/\s*/, '').trim();
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cc-plus';
  const majour = (ouvert) => {
    btn.setAttribute('aria-expanded', String(ouvert));
    btn.setAttribute('aria-label', (ouvert ? 'Replier : ' : 'Comment ça marche : ') + nom);
    btn.innerHTML = (ouvert ? 'Replier ' : '') + '<span class="cc-fleche" aria-hidden="true">▾</span>';
  };
  majour(false);
  btn.addEventListener('click', () => {
    const ouvert = block.classList.toggle('ouvert');
    majour(ouvert);
    if (ouvert && window.surveillerAnimations) requestAnimationFrame(() => window.surveillerAnimations(block)); // schémas animés : en pause hors de l'écran
    if (ouvert) block.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  block.firstElementChild.appendChild(btn);
}
document.querySelectorAll('.cc-grille .project-block').forEach(brancherTuile);

/* Projets supplémentaires (texte seul) ajoutés depuis l'admin, onglet
   « Textes des pages » : data/pages.json → extraProjects. Ils
   s'affichent dans une dernière rubrique « Et aussi », en tuiles comme les autres. */
window.pagesDataPromise.then(d => {
  const list = (d && Array.isArray(d.extraProjects) ? d.extraProjects : []).filter(p => p && typeof p.title === 'string' && p.title.trim());
  if (!list.length) return;
  const wrap = document.querySelector('main section.tight .container');
  const groupe = document.createElement('section');
  groupe.className = 'cc-groupe';
  groupe.setAttribute('aria-labelledby', 'groupe-aussi');
  groupe.innerHTML = '<h2 class="cc-groupe-titre" id="groupe-aussi">Et aussi <small>' + list.length + '</small></h2><div class="cc-grille"></div>';
  const grille = groupe.lastChild;
  const colors = ['--cyan', '--magenta', '--violet'];
  list.forEach((p, n) => {
    const paragraphs = (Array.isArray(p.paragraphs) ? p.paragraphs : []).filter(x => typeof x === 'string' && x.trim());
    const block = document.createElement('div');
    block.className = 'project-block project-text-only';
    block.innerHTML = '<div>' +
      (p.eyebrow ? '<div class="project-eyebrow" style="color:var(' + colors[n % 3] + ');">// ' + escapeHtml(p.eyebrow) + '</div>' : '') +
      '<h3>' + renderRichText(p.title) + '</h3>' +
      '<div class="project-desc">' + paragraphs.map(x => '<p>' + renderRichText(x) + '</p>').join('') + '</div>' +
      (p.stack ? '<div class="project-stack">' + escapeHtml(p.stack) + '</div>' : '') +
      '</div>';
    grille.appendChild(block);
    brancherTuile(block);
  });
  wrap.appendChild(groupe);
});

/* Chaînes de pastilles (schémas) : pliées sur deux lignes quand elles ne tiennent pas dans leur colonne (voir style.css, .est-plie). */
document.querySelectorAll('.ap-chaine').forEach((ol) => {
  const ajuster = () => {
    ol.classList.remove('est-plie');
    if (ol.scrollWidth > ol.clientWidth + 1) ol.classList.add('est-plie');
  };
  ajuster();
  if ('ResizeObserver' in window) new ResizeObserver(ajuster).observe(ol.parentElement);
  if (document.fonts) document.fonts.ready.then(ajuster);
});
