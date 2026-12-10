/* Idée 45 (10/12/2026) : page « Soirées customs » (customs.html), classement lu chez le BOT Aulit (simulé ici). */
const { chromium } = require('playwright');
const { BASE, launchOpts } = require('./lib');
let pass = 0, fail = 0;
const check = (l, c) => { console.log((c ? 'PASS' : 'FAIL') + ' — ' + l); c ? pass++ : fail++; };

const ligne = (nom, points, jeux) => ({ nom, soirees: 2, victoires: 1, points, jeux });
const DONNEES = {
  saison: { titre: 'Hiver 2026-2027', nom: 'Hiver', de: 'décembre', a: 'février' }, bareme: { presence: 1, victoire: 3, bonus: 2 },
  lignes: [ligne('Kaelith_', 17, ['VAL', 'AU']), ligne('<img src=x onerror="window.__xss=1">', 14, ['VAL']), ligne('Nyxhalo', 13, ['AU']), ligne('PseudoVraimentTresTresLongPourVoir', 4, ['AU'])],
  jeux: [{ court: 'VAL', nom: 'Valorant', lignes: [ligne('Kaelith_', 9)] }, { court: 'AU', nom: 'Among Us', lignes: [ligne('Nyxhalo', 13)] }],
  prochaine: { jeu: 'Overwatch 2', format: '2 équipes de 5', quand: Date.parse('2026-12-18T20:00:00Z'), inscrits: 11 },
  archives: [{ saison: 'Automne 2026', lignes: [ligne('Ancien', 30)] }],
};

(async () => {
  const browser = await chromium.launch(launchOpts);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const errs = [];
  const ouvrir = async (reponse) => {
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
    await p.route('https://bot.aulit42369.fr/**', (r) => r.fulfill({ headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', ...reponse }));
    await p.goto(BASE + '/customs.html'); await p.waitForTimeout(600);
    return p;
  };

  let p = await ouvrir({ status: 200, body: JSON.stringify(DONNEES) });
  check('classement affiché, 4 joueurs, saison nommée', await p.locator('#cuTable tbody tr').count() === 4 && /Hiver 2026-2027/.test(await p.locator('#cuSaison').textContent()));
  check('pseudo échappé (pas d\'injection)', !(await p.evaluate(() => window.__xss)) && await p.locator('#cuTable img').count() === 0);
  check('prochaine soirée : jour et heure de Paris, jeu, inscrits', /18\/12 · 21:00/.test(await p.locator('#cuQuand').textContent()) && /Overwatch 2 .* 11 inscrits/.test(await p.locator('#cuQuoi').textContent()));
  await p.click('#cuOnglets button:has-text("Among Us")');
  check('onglet d\'un jeu : son classement seulement', await p.locator('#cuTable tbody tr').count() === 1 && await p.locator('#cuOnglets button[aria-pressed="true"]').textContent() === 'Among Us');
  await p.click('#cuOnglets button:has-text("Tous les jeux")');
  check('retour à tous les jeux', await p.locator('#cuTable tbody tr').count() === 4);
  check('saison passée repliée', await p.locator('#cuArchives details').count() === 1);
  check('lien du pied de page marqué page courante', await p.locator('.footer-nav a[aria-current="page"]').textContent() === 'Soirées customs');
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  if (process.env.CAPTURES) await p.screenshot({ path: process.env.CAPTURES + '/site-1440.png', fullPage: true });
  await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(200);
  check('pas de défilement horizontal (1440 et 360 px)', large && await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  if (process.env.CAPTURES) await p.screenshot({ path: process.env.CAPTURES + '/site-360.png', fullPage: true });
  await p.close();

  p = await ouvrir({ status: 200, body: JSON.stringify({ ...DONNEES, lignes: [], jeux: [], prochaine: null, archives: [] }) });
  check('saison vide : message, pas d\'onglets, soirée « Bientôt annoncée »', /Personne au classement/.test(await p.locator('#cuTable').textContent()) && await p.locator('#cuOnglets').isHidden() && /Bientôt/.test(await p.locator('#cuQuand').textContent()));
  await p.close();

  p = await ouvrir({ status: 502, body: '{}' });
  check('bot en panne : message clair', /ne répond pas/.test(await p.locator('#cuTable').textContent()));
  await p.close();

  check('aucune erreur JS', errs.length === 0);
  if (errs.length) console.log(errs);
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
