/**
 * lib/qrPoster.js
 *
 * Branded QR poster (A5 @ 300dpi = 1748 x 2480), drawn in the browser so every
 * business on every account gets the SAME design with its own name. Pass a
 * staffName to get the staff version ("Served by <name>"). The QR is drawn on
 * a white card with a wide quiet zone and its colours are never altered, so it
 * always stays scannable.
 */
var W = 1748;
var H = 2480;
var FONT = "'Plus Jakarta Sans', Poppins, Arial, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function spacedText(ctx, txt, cx, cy, gap) {
  var widths = [];
  var total = 0;
  var i;
  for (i = 0; i < txt.length; i++) {
    var w = ctx.measureText(txt.charAt(i)).width;
    widths.push(w);
    total += w;
  }
  total += gap * (txt.length - 1);
  var x = cx - total / 2;
  ctx.textAlign = 'left';
  for (i = 0; i < txt.length; i++) {
    ctx.fillText(txt.charAt(i), x, cy);
    x += widths[i] + gap;
  }
  ctx.textAlign = 'center';
}

function star(ctx, cx, cy, R) {
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var r = i % 2 === 0 ? R : R * 0.4;
    var a = -Math.PI / 2 + i * Math.PI / 5;
    var px = cx + r * Math.cos(a);
    var py = cy + r * Math.sin(a);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function fitText(ctx, txt, weight, startSize, minSize, maxWidth) {
  var size = startSize;
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  while (size > minSize && ctx.measureText(txt).width > maxWidth) {
    size -= 4;
    ctx.font = weight + ' ' + size + 'px ' + FONT;
  }
  while (txt.length > 4 && ctx.measureText(txt).width > maxWidth) {
    txt = txt.substring(0, txt.length - 2);
    if (ctx.measureText(txt + '...').width <= maxWidth) { txt = txt + '...'; break; }
  }
  return txt;
}

// Draws the whole poster in 1748 x 2480 coordinates. Callers can scale the
// context first to draw a smaller preview.
export function drawBrandedPoster(ctx, qrImg, businessName, staffName) {
  var name = (businessName || '').trim() || 'Our Business';
  var staff = (staffName || '').trim();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  var bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#111827');
  bg.addColorStop(1, '#080c18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // orange banner with curved bottom
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(W / 2, -150, (W + 700) / 2, 750, 0, 0, Math.PI * 2);
  ctx.clip();
  var bn = ctx.createLinearGradient(0, 0, W * 0.9, 650);
  bn.addColorStop(0, '#7C3AED');
  bn.addColorStop(1, '#4F46E5');
  ctx.fillStyle = bn;
  ctx.fillRect(0, 0, W, 700);
  var circles = [[260, 120, 260, 0.12], [1550, 60, 330, 0.10], [1380, 420, 150, 0.09], [120, 430, 110, 0.09]];
  for (var c = 0; c < circles.length; c++) {
    ctx.fillStyle = 'rgba(255,255,255,' + circles[c][3] + ')';
    ctx.beginPath();
    ctx.arc(circles[c][0], circles[c][1], circles[c][2], 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // banner text
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '500 40px ' + FONT;
  spacedText(ctx, 'THANK YOU FOR VISITING', W / 2, 185, 10);

  var shownName = fitText(ctx, name, '800', 200, 84, 1500);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(shownName, W / 2, 360);

  // headline area
  if (staff) {
    ctx.fillStyle = '#C4B5FD';
    ctx.font = '700 38px ' + FONT;
    spacedText(ctx, 'SERVED BY', W / 2, 690, 12);
    var shownStaff = fitText(ctx, staff, '800', 120, 60, 1400);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(shownStaff, W / 2, 780);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 100px ' + FONT;
    ctx.fillText('Enjoyed your visit?', W / 2, 765);
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 46px ' + FONT;
  ctx.fillText('Scan the code & share your experience', W / 2, 868);

  // QR card with orange glow
  var cw = 1200;
  var cx0 = (W - cw) / 2;
  var cy0 = 960;
  ctx.save();
  ctx.shadowColor = 'rgba(124,58,237,0.55)';
  ctx.shadowBlur = 120;
  ctx.shadowOffsetY = 30;
  ctx.fillStyle = '#ffffff';
  rr(ctx, cx0, cy0, cw, cw, 70);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#7C3AED';
  ctx.lineWidth = 9;
  var corners = [[cx0 + 38, cy0 + 38, 1, 1], [cx0 + cw - 38, cy0 + 38, -1, 1], [cx0 + 38, cy0 + cw - 38, 1, -1], [cx0 + cw - 38, cy0 + cw - 38, -1, -1]];
  for (var k = 0; k < corners.length; k++) {
    var ax = corners[k][0], ay = corners[k][1], sx = corners[k][2], sy = corners[k][3];
    ctx.beginPath();
    ctx.moveTo(ax + sx * 70, ay);
    ctx.lineTo(ax, ay);
    ctx.lineTo(ax, ay + sy * 70);
    ctx.stroke();
  }

  ctx.drawImage(qrImg, cx0 + 120, cy0 + 120, 960, 960);

  // SCAN ME pill
  var pw = 440, ph = 100;
  var px = (W - pw) / 2;
  var py = cy0 - ph / 2;
  ctx.fillStyle = '#7C3AED';
  rr(ctx, px, py, pw, ph, 50);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px ' + FONT;
  spacedText(ctx, 'SCAN ME', W / 2, py + ph / 2 + 2, 3);

  // stars, quote, footer
  ctx.fillStyle = '#fbbf24';
  for (var s = 0; s < 5; s++) star(ctx, W / 2 + (s - 2) * 96, 2262, 40);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'italic 500 46px ' + FONT;
  ctx.fillText('\u201CYour kind words help us serve you better.\u201D', W / 2, 2352);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 30px ' + FONT;
  spacedText(ctx, 'Powered by ReviewBooster', W / 2, 2428, 2);
}

function loadSvgImage(svgEl, size) {
  var clone = svgEl.cloneNode(true);
  clone.setAttribute('width', String(size));
  clone.setAttribute('height', String(size));
  if (!clone.getAttribute('xmlns')) clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  var data = new XMLSerializer().serializeToString(clone);
  var blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  return new Promise(function(resolve, reject) {
    var img = new Image();
    img.onload = function() { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function() { URL.revokeObjectURL(url); reject(new Error('QR image failed to load')); };
    img.src = url;
  });
}

function slug(s) {
  return String(s || '').trim().replace(/\s+/g, '-').toLowerCase();
}

export async function downloadBrandedQrPoster(svgEl, businessName, staffName) {
  try {
    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      await Promise.all([
        document.fonts.load('800 100px "Plus Jakarta Sans"'),
        document.fonts.load('700 40px "Plus Jakarta Sans"'),
        document.fonts.load('500 40px "Plus Jakarta Sans"'),
      ]);
    }
  } catch (e) {}

  var qrImg = await loadSvgImage(svgEl, 960);
  var canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  drawBrandedPoster(canvas.getContext('2d'), qrImg, businessName, staffName);

  var fileName = (slug(businessName) || 'review') + (staffName ? '-' + slug(staffName) + '-qr.png' : '-qr-code.png');
  return new Promise(function(resolve) {
    canvas.toBlob(function(blob) {
      if (!blob) { resolve(); return; }
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
      resolve();
    }, 'image/png');
  });
}