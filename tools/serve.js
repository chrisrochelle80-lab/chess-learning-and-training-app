// Local preview with the same content security limits as the published page.
const http = require('http'), fs = require('fs'), p = require('path'), root = p.join(__dirname, '../app');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.csv': 'text/csv' };
http.createServer((q, r) => { const f = p.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[p.extname(f)] || 'text/plain', 'content-security-policy': "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob:; connect-src 'self'; worker-src 'self' blob:" }); fs.createReadStream(f).pipe(r); }).listen(8123, '127.0.0.1');
