// run: node app.js tc1.json
const fs = require('fs');
const path = require('path');

const file = process.argv[2] || 'tc2.json';
const raw = fs.readFileSync(path.resolve(__dirname, file), 'utf8');
const data = JSON.parse(raw);

// pull n,k
const { n, k } = data.keys;

// ---------- helpers ----------

// decode "value" (string) in given base (2..36) to BigInt
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';
function toBigIntInBase(str, base) {
  if (base < 2 || base > 36) throw new Error('base out of range');
  let acc = 0n;
  for (const ch of str.toLowerCase()) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) throw new Error(`invalid digit '${ch}' for base ${base}`);
    acc = acc * BigInt(base) + BigInt(d);
  }
  return acc;
}

// Lagrange interpolation at x=0: f(0)
function constantAtZero(pts) {
  let c = 0n;

  for (let i = 0; i < pts.length; i++) {
    const { x: xi, y: yi } = pts[i];
    let num = 1n;
    let den = 1n;

    for (let j = 0; j < pts.length; j++) {
      if (i === j) continue;
      const { x: xj } = pts[j];
      num *= -xj;          // multiply (-x_j)
      den *= (xi - xj);    // multiply (x_i - x_j)
    }

    // term = yi * (num/den)  (guaranteed integer division for Shamir-style tasks)
    let term = yi * num;
    // keep denominator positive for stable division sign
    if (den < 0n) { term = -term; den = -den; }
    term = term / den;
    c += term;
  }

  return c;
}

// ---------- read points ----------

const allPoints = Object.entries(data)
  .filter(([key]) => key !== 'keys')
  .map(([key, obj]) => {
    const x = BigInt(key);
    const base = parseInt(obj.base, 10);
    const y = toBigIntInBase(String(obj.value), base);
    return { x, y };
  });

// safety: ensure we actually got n points (optional)
if (allPoints.length !== n) {
  // not fatal, but good to know
  // console.error(`note: expected n=${n}, got ${allPoints.length}`);
}

// sort by x and take first k deterministically
allPoints.sort((a, b) => (a.x < b.x ? -1 : a.x > b.x ? 1 : 0));
const sample = allPoints.slice(0, k);

// ---------- compute & print ----------
const secret = constantAtZero(sample);
console.log("Recovered secret (c):",secret.toString());
