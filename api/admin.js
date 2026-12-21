const { get, list, put } = require('@vercel/blob');
const { timingSafeEqual } = require('node:crypto');
const states = ['Received','Preparing','Ready','Collected','Cancelled'];
const escape = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

async function read(path) {
  const file = await get(path,{access:'private',useCache:false});
  if (!file?.stream) throw Error('Missing order');
  return {order:await new Response(file.stream).json(), etag:file.blob.etag};
}

module.exports = async (req,res) => {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; form-action 'self'");
  const password = process.env.SIP_ADMIN_PASSWORD;
  const expected = Buffer.from('Basic '+Buffer.from('admin:'+password).toString('base64'));
  const auth = Buffer.from(req.headers.authorization || '');
  if (!password || expected.length !== auth.length || !timingSafeEqual(expected,auth)) {
    res.setHeader('WWW-Authenticate','Basic realm="Tumkur pickup"');
    return res.status(401).end('Sign in required');
  }
  if (req.method === 'POST') {
    const {path,status} = req.body || {};
    if (req.headers.origin !== 'https://'+req.headers.host || !states.includes(status) ||
        typeof path !== 'string' || !/^orders\/\d{13}-[a-f0-9]{8}\.json$/.test(path)) return res.status(403).end();
    const {order,etag} = await read(path);
    await put(path, JSON.stringify({...order,status}),{access:'private',ifMatch:etag,contentType:'application/json'});
    return res.redirect(303,'/admin.php');
  }
  if (req.method !== 'GET') return res.status(405).end();
  const {blobs,cursor} = await list({prefix:'orders/',limit:20,cursor:req.query.cursor});
  const rows = await Promise.all(blobs.map(async ({pathname}) => {
    const {order:o} = await read(pathname);
    return `<hr><h3>#${o.id} · ${escape(o.customer)} · ₹${o.total}</h3>
      <p>${o.phone} · ${new Date(o.time).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}<br>${escape(o.items.join(', '))}</p>
      <form method="post"><input type="hidden" name="path" value="${pathname}">
      <label>Status<select name="status">${states.map(s=>'<option '+(s===o.status?'selected':'')+'>'+s+'</option>').join('')}</select></label>
      <button class="btn">Update order</button></form>`;
  }));
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Pickup orders</title><link rel="stylesheet" href="/assets/fonts.css"><link rel="stylesheet" href="/style.css">
    <main class="block"><a class="label" href="/">Tumkur’s Sip</a><h2>Pickup orders</h2>
    ${rows.join('') || 'No orders yet.'}
    ${cursor ? '<a href="?cursor='+encodeURIComponent(cursor)+'">Older orders</a>' : ''}</main></html>`);
};
