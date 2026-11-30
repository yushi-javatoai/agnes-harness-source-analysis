import fs from 'node:fs';

fs.copyFileSync('dist-pages/index.html', 'dist-pages/404.html');
fs.writeFileSync('dist-pages/.nojekyll', '');
console.log('pages: 404.html and .nojekyll written');
