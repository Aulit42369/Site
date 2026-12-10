/* Kit média : le bloc « Audience moyenne » reste masqué tant qu'aucun chiffre n'est saisi
   dans l'admin (« Textes des pages » > Partenaires, clés partenaires.s1 à s3, écrites chaque début de mois par l'Agence Aulit).
   « À venir », « - » ou vide = pas de chiffre. */
window.pagesDataPromise.then(() => {
  const bloc = document.getElementById('kitAudience');
  if (!bloc) return;
  const chiffres = [...bloc.querySelectorAll('.kit-n')];
  const vide = (el) => /^(à venir|-|—|)$/i.test(el.textContent.trim());
  bloc.hidden = chiffres.every(vide);
  chiffres.forEach((el) => { el.closest('.km-mesure').hidden = vide(el); }); // une mesure sans chiffre ne s'affiche pas
});
