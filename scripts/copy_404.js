import fs from 'fs';
import path from 'path';

const dist = path.resolve('dist');
const domain = fs.readFileSync(path.join(dist, 'CNAME'), 'utf8').trim();
if (domain !== 'www.guttienutrition.com') throw new Error('Check the Pages custom domain before deploying.');

// Preserve the old directory of duplicate pages when publishing the Vite build.
const legacy = path.join(dist, 'info-page');
fs.mkdirSync(legacy, { recursive: true });
for (const file of fs.readdirSync('info-page').filter(name => name.endsWith('.html'))) {
    if (!fs.existsSync(path.join(dist, file))) throw new Error('Missing replacement for ' + file);
    const url = file === 'index.html' ? '/' : '/' + file;
    fs.writeFileSync(path.join(legacy, file), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Guttie Nutrition</title>
<link rel="canonical" href="https://${domain}${url}">
<meta http-equiv="refresh" content="0;url=${url}"></head>
<body><a href="${url}">Continue to Guttie Nutrition</a></body></html>`);
}

// Use absolute links so this works for missing URLs at any depth.
fs.writeFileSync(path.join(dist, '404.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Page not found | Guttie Nutrition</title>
<style>
@font-face{font-family:Fraunces;src:url('/fonts/fraunces.woff2')}
@font-face{font-family:Quicksand;src:url('/fonts/quicksand.woff2')}
body{background:#fffbef;color:#103e34;margin:0;text-align:center;font:550 1.15rem/1.6 Quicksand,sans-serif}
main{padding:10vh 6vw}h1{font:550 clamp(2.4rem,5vw,5.25rem)/1.05 Fraunces,serif;letter-spacing:-.03em}
a{display:inline-block;background:#103e34;color:white;padding:14px 22px;margin:6px;border-radius:32px;font-weight:700}
</style></head><body><main>
<img src="/assets/guttie-emblem.png" width="172" height="172" alt="Guttie Nutrition">
<h1>We couldn’t find that page.</h1>
<a href="/">Go to the homepage</a> <a href="/resources.html">Browse the guides</a>
</main></body></html>`);
