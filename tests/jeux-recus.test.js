/* Idées 8 et 15 (10/12/2026) : page « Jeux testés » (jeux-recus.html), onglet admin « Jeux reçus »,
   bloc « Le mois de … » du kit média (partenaires.html). */
const { chromium } = require('playwright');
const { BASE, launchOpts } = require('./lib');
const { installFakeGithub } = require('./fakegh');
let pass = 0, fail = 0;
const check = (l, c) => { console.log((c ? 'PASS' : 'FAIL') + ' — ' + l); c ? pass++ : fail++; };
const jour = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

(async () => {
  const browser = await chromium.launch(launchOpts);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const errs = [];
  const json = (body) => (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

  // ---- page publique ----
  let p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/data/jeux-recus.json*', json({ schemaVersion: 1, jeux: [
    { id: 'recent', nom: 'Récent <img src=x onerror="window.__xss=1">', steam: 548430, instantGaming: 'https://www.instant-gaming.com/fr/6323-acheter-deep-rock-galactic-pc-jeu-steam/', avis: 'Top <b>coop</b>',
      clip: 'https://www.youtube.com/watch?v=abc', lives: [{ date: jour(3), minutes: 95, vod: '123456', t: 3725 }, { date: jour(20), minutes: 30 }] },
    { id: 'vieux', nom: 'Vieux', clip: 'https://www.twitch.tv/aulit42369/clip/Abc', lives: [{ date: '2026-10-17', minutes: 110, vod: '999' }] },
    { id: 'piege', nom: 'Piège', clip: 'javascript:alert(1)', instantGaming: 'https://evil.test/', lives: [{ date: '2026-10-05', minutes: 0 }] },
    { id: 'cache', nom: 'Caché', masque: true, lives: [{ date: '2026-10-10', minutes: 50 }] },
  ] }));
  await p.goto(BASE + '/jeux-recus.html'); await p.waitForTimeout(700);
  check('3 cartes visibles (carte masquée absente)', await p.locator('.jr-fiche').count() === 3);
  check('rangées par mois, le plus récent d\'abord', (await p.locator('.jr-mois > h2').count()) === 2 && (await p.locator('.jr-mois h3').first().textContent()).startsWith('Récent'));
  check('nom et avis échappés (pas d\'injection)', !(await p.evaluate(() => window.__xss)) && (await p.locator('.jr-avis').first().innerHTML()).includes('&lt;b&gt;'));
  check('durée totale de 2 lives et « 2 lives »', /2 h 05 de jeu/.test(await p.locator('.jr-quand').first().textContent()) && /2 lives/.test(await p.locator('.jr-quand').first().textContent()));
  const btn1 = await p.locator('.jr-fiche').first().locator('.btn').getAttribute('href');
  check('rediffusion récente : « Revoir le live » au bon moment', btn1 === 'https://www.twitch.tv/videos/123456?t=1h2m5s');
  const vieux = p.locator('.jr-fiche', { hasText: 'Vieux' });
  check('rediffusion trop ancienne : bascule sur le meilleur clip', (await vieux.locator('.btn').textContent()) === 'Voir le meilleur clip' && (await vieux.locator('.btn').getAttribute('href')).includes('/clip/Abc'));
  const ig = await p.locator('.jr-fiche').first().locator('a', { hasText: 'Instant Gaming' }).getAttribute('href');
  check('lien Instant Gaming avec le code partenaire', ig.includes('igr=gamer-13b7842') && (await p.locator('.jr-fiche').first().locator('a', { hasText: 'Instant Gaming' }).getAttribute('rel')).includes('sponsored'));
  check('lien Steam et visuel Steam', (await p.locator('.jr-fiche').first().locator('a', { hasText: 'Steam' }).first().getAttribute('href')) === 'https://store.steampowered.com/app/548430/' && (await p.locator('.jr-fiche img').first().getAttribute('src')).includes('/apps/548430/header.jpg'));
  const piege = p.locator('.jr-fiche', { hasText: 'Piège' });
  check('liens douteux refusés (javascript:, autre site)', await piege.locator('a').count() === 0);
  check('étiquette « Clé offerte par l\'éditeur » sur chaque carte', await p.locator('.jr-cle').count() === 3);
  check('lien « Jeux testés » du pied de page marqué page courante', await p.locator('.footer-nav a[aria-current="page"]', { hasText: 'Jeux testés' }).count() === 1);
  const large = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  await p.setViewportSize({ width: 360, height: 800 }); await p.waitForTimeout(200);
  check('pas de défilement horizontal (1440 et 360 px)', large && await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await p.close();

  p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/data/jeux-recus.json*', (r) => r.fulfill({ status: 404, body: '' }));
  await p.goto(BASE + '/jeux-recus.html'); await p.waitForTimeout(500);
  check('sans fichier : message d\'attente, aucune carte', await p.locator('.jr-fiche').count() === 0 && /prochain live/.test(await p.locator('#jrListe').textContent()));
  await p.goto(BASE + '/index.html'); await p.waitForTimeout(300);
  check('accueil : lien « Jeux testés » dans le pied de page', await p.locator('.footer-nav a[href="jeux-recus.html"]').count() === 1);
  await p.close();

  // ---- kit média : bloc du mois ----
  p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.route('**/data/pages.json*', (r) => r.fulfill({ status: 404, body: '' }));
  await p.goto(BASE + '/partenaires.html'); await p.waitForTimeout(500);
  check('kit média : bloc masqué sans chiffre', await p.locator('#kitAudience').isHidden());
  await p.unroute('**/data/pages.json*');
  await p.route('**/data/pages.json*', json({ schemaVersion: 1, texts: { 'partenaires.mois': 'novembre', 'partenaires.maj': 'Mis à jour le 1er décembre 2026', 'partenaires.s1': '9', 'partenaires.s2': '70', 'partenaires.s2d': '16 soirées', 'partenaires.s3': '400', 'partenaires.s4': 'VALORANT\nOnce Human\nDice Hoarder' } }));
  await p.goto(BASE + '/partenaires.html'); await p.waitForTimeout(600);
  check('kit média : « Le mois de novembre » et 4 mesures', await p.locator('#kitAudience').isVisible() && (await p.locator('.km-tete h2').textContent()).includes('novembre') && await p.locator('.km-mesure').count() === 4);
  check('kit média : 70 h, 16 soirées, 3 jeux sur 3 lignes', (await p.locator('.km-mesure').nth(1).textContent()).includes('70h') && (await p.locator('.km-mesure').nth(1).textContent()).includes('16 soirées') && (await p.locator('.km-jeux').innerHTML()).split('<br>').length === 3);
  await p.unroute('**/data/pages.json*');
  await p.route('**/data/pages.json*', json({ schemaVersion: 1, texts: { 'partenaires.mois': 'novembre', 'partenaires.s1': '9', 'partenaires.s2': '70', 'partenaires.s3': 'À venir', 'partenaires.s4': 'VALORANT' } }));
  await p.goto(BASE + '/partenaires.html'); await p.waitForTimeout(600);
  check('kit média : une mesure sans chiffre est masquée', await p.locator('.km-mesure:visible').count() === 3 && !(await p.locator('#kitAudience').innerText()).includes('À venir'));
  check('kit média : lien vers les jeux reçus', await p.locator('.km-pied a[href="jeux-recus.html"]').count() === 1);
  await p.close();

  // ---- admin ----
  const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message));
  page.on('dialog', (d) => d.accept());
  const gh = await installFakeGithub(page);
  await page.goto(BASE + '/admin.html');
  await page.waitForFunction(() => !document.getElementById('statusMsg').classList.contains('show'), null, { timeout: 10000 });
  await page.click('[data-tab="jeuxrecus"]');
  check('admin : onglet vide au départ', await page.locator('#jeuxRecusEditor details').count() === 0);
  await page.click('#addJeuRecuBtn');
  await page.locator('[data-ri="0"][data-rf="nom"]').fill('Deep Rock Galactic');
  await page.locator('[data-ri="0"][data-rf="steam"]').fill('abc');
  await page.click('#saveJeuxRecusBtn'); await page.waitForTimeout(200);
  check('admin : numéro Steam non numérique refusé', await page.isVisible('#statusMsg.err') && !gh.puts.some((x) => x.p === 'data/jeux-recus.json'));
  await page.locator('[data-ri="0"][data-rf="steam"]').fill('548430');
  await page.locator('[data-ri="0"][data-li="0"][data-lf="minutes"]').fill('200');
  await page.locator('[data-ri="0"][data-rf="avis"]').fill('Rock and Stone.');
  await page.keyboard.press('Control+s'); await page.waitForTimeout(400);
  const w = gh.puts.find((x) => x.p === 'data/jeux-recus.json');
  check('admin : jeux-recus.json écrit (id, steam, minutes, avis)', w && w.obj.schemaVersion === 1 && w.obj.jeux[0].id === 'deep-rock-galactic' && w.obj.jeux[0].steam === 548430 && w.obj.jeux[0].lives[0].minutes === 200 && w.obj.jeux[0].avis === 'Rock and Stone.');
  await page.click('[data-tab="historique"]'); await page.waitForTimeout(300);
  check('admin : « Jeux reçus » dans l\'historique', (await page.locator('#histFile option').allTextContents()).includes('Jeux reçus'));
  check('aucune erreur JS', errs.length === 0);
  if (errs.length) console.log(errs);
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
