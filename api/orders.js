const { put } = require('@vercel/blob');
const menu = require('../public/menu.json');
const { randomUUID } = require('node:crypto');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return res.status(415).end();
  const { customer, phone, bag, total } = req.body || {};
  if (typeof customer !== 'string' || !customer.trim() || customer.length > 80 ||
      typeof phone !== 'string' || !/^[6-9]\d{9}$/.test(phone) ||
      !bag || typeof bag !== 'object' || !Object.keys(bag).length) return res.status(422).end();

  let sum = 0;
  const items = [];
  for (const [key, qty] of Object.entries(bag)) {
    if (!Object.hasOwn(menu,key) || !Array.isArray(menu[key]) ||
        !Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(422).end();
    const [name,price] = menu[key];
    items.push(qty + ' × ' + name);
    sum += price * qty;
  }
  if (sum !== total) return res.status(409).json({error:'Price changed'});
  const time = Date.now();
  const id = randomUUID().slice(0,8);
  const order = { id, time, customer:customer.trim(), phone, items, total, status:'Received' };
  // Reverse timestamps make the latest orders appear first in Blob listings.
  await put('orders/' + (9999999999999-time) + '-' + id + '.json', JSON.stringify(order),
    { access:'private', contentType:'application/json' });
  res.status(201).json({id});
};
