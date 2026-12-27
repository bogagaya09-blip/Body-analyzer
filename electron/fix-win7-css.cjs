// Converts Tailwind v4 oklch() colors to standard rgb()/rgba() inside built dist/ files
// so Electron 22 (Chromium 108 on Windows 7 32-bit) renders every color accurately.
const fs = require('fs');
const path = require('path');

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function linearToSrgb(c) {
  const v = clamp01(c);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

function oklchToRgba(L, C, H, alpha) {
  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  const r = Math.round(linearToSrgb(rLin) * 255);
  const g = Math.round(linearToSrgb(gLin) * 255);
  const bl = Math.round(linearToSrgb(bLin) * 255);

  if (alpha !== undefined && alpha < 1) {
    return `rgba(${r}, ${g}, ${bl}, ${Number(clamp01(alpha).toFixed(3))})`;
  }
  return `rgb(${r}, ${g}, ${bl})`;
}

const OKLCH_RE = /oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?(?:\s*\/\s*([\d.]+)(%?))?\s*\)/gi;

function convertOklchInText(text) {
  let count = 0;
  const out = text.replace(OKLCH_RE, (_match, lRaw, lPct, cRaw, hRaw, aRaw, aPct) => {
    count++;
    const L = lPct === '%' ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
    const C = parseFloat(cRaw);
    const H = parseFloat(hRaw);
    let alpha;
    if (aRaw !== undefined) {
      alpha = aPct === '%' ? parseFloat(aRaw) / 100 : parseFloat(aRaw);
    }
    return oklchToRgba(L, C, H, alpha);
  });
  return { out, count };
}

function processCssFile(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const { out, count } = convertOklchInText(src);
  if (count > 0) {
    fs.writeFileSync(filePath, out, 'utf8');
    console.log(`[win7-css] Converted ${count} oklch() in ${filePath}`);
  }
}

function processHtmlStyleBlocks(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  let total = 0;
  const out = src.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, open, css, close) => {
    const res = convertOklchInText(css);
    total += res.count;
    return open + res.out + close;
  });
  if (total > 0) {
    fs.writeFileSync(filePath, out, 'utf8');
    console.log(`[win7-css] Converted ${total} oklch() in ${filePath} <style> blocks`);
  }
}

function main() {
  const distDir = path.join(__dirname, '..', 'dist');
  const assetsDir = path.join(distDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    for (const file of fs.readdirSync(assetsDir)) {
      if (file.endsWith('.css')) {
        processCssFile(path.join(assetsDir, file));
      }
    }
  }
  const qaHtml = path.join(distDir, 'quantum-analyzer.html');
  if (fs.existsSync(qaHtml)) {
    processHtmlStyleBlocks(qaHtml);
  }
  const idxHtml = path.join(distDir, 'index.html');
  if (fs.existsSync(idxHtml)) {
    processHtmlStyleBlocks(idxHtml);
  }
}

main();
