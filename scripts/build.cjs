const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'public');
fs.mkdirSync(output, { recursive: true });
if (fs.existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace('<script src="./assets/book-club.js">', '<script src="./assets/supabase-config.js"></script><script type="module" src="./assets/ilm-cloud.js"></script><script src="./assets/book-club.js">')
  .replace('<script src="./assets/reading-challenge.js"></script>', '')
  .replace('</body>', '<script src="./assets/bookshelf-pro.js"></script><script src="./assets/reader-groups.js"></script><script src="./assets/reading-challenge.js"></script></body>');
fs.writeFileSync(path.join(output, 'index.html'), indexHtml);
fs.copyFileSync(path.join(root, 'Hayot Strategiyam.html'), path.join(output, 'Hayot Strategiyam.html'));
fs.copyFileSync(path.join(root, 'admin.html'), path.join(output, 'admin.html'));
fs.cpSync(path.join(root, 'assets'), path.join(output, 'assets'), { recursive: true });
const publicConfig = {
  url: process.env.SUPABASE_URL || 'https://kscwtfwpwuoyigrczztr.supabase.co',
  anonKey: process.env.SUPABASE_ANON_KEY || 'sb_publishable_c3UTmaEKrFtjlkRiq6WBIg_IQvMkx2k',
};
fs.writeFileSync(path.join(output, 'assets', 'supabase-config.js'), `window.ILM_SUPABASE_CONFIG=${JSON.stringify(publicConfig)};\n`);
fs.copyFileSync(path.join(root, 'assets', 'ilm-cloud-entry.js'), path.join(output, 'assets', 'ilm-cloud.js'));
console.log('Static site built in public/. Supabase client is loaded as a browser module; server secrets stay private.');
