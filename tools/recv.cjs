// Receives what the Figma plugin sends (frame trees, original images, SVG and PNG leaves) and writes it to raw/.
// The Desktop Bridge plugin may only reach localhost:9223-9232; this listens on 9230.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', 'raw');
for (const d of ['json', 'img', 'svg', 'png', 'ref']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
const log = (m) => fs.appendFileSync(path.join(ROOT, 'log.txt'), new Date().toISOString().slice(11, 19) + ' ' + m + '\n');
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') return res.end();
  if (req.method === 'GET' && req.url.startsWith('/tools/')) {
    const f = path.join(__dirname, path.basename(req.url.split('?')[0]));
    return fs.existsSync(f) ? res.end(fs.readFileSync(f)) : (res.statusCode = 404, res.end('no'));
  }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    const [, kind, name] = req.url.split('?')[0].split('/');
    try {
      if (kind === 'svg') {
        const key = crypto.createHash('sha1').update(body).digest('hex').slice(0, 16);
        const f = path.join(ROOT, 'svg', key + '.svg');
        if (!fs.existsSync(f)) fs.writeFileSync(f, body);
        return res.end(key);
      }
      if (kind === 'log') { log(body.toString()); return res.end('ok'); }
      if (['json', 'img', 'png', 'ref'].includes(kind) && name) {
        fs.writeFileSync(path.join(ROOT, kind, decodeURIComponent(name)), body);
        if (kind === 'json') log('json ' + name + ' ' + body.length);
        return res.end('ok');
      }
      res.statusCode = 404; res.end('no');
    } catch (e) { res.statusCode = 500; res.end(String(e)); }
  });
}).listen(9230, 'localhost', () => console.log('recv on 9230'));
