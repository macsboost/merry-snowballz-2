export async function logo(canvas) {
  await document.fonts.load('100px L');
  const c = canvas.getContext('2d');
  c.textAlign = 'center';
  c.lineJoin = 'round';
  function word(s, x, y, size, width, rotation, a, b, edge, base) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.font = size + 'px L';
    c.scale(width / c.measureText(s).width, 1);
    const g = c.createLinearGradient(0, -size * 0.7, 0, 0);
    g.addColorStop(0, a);
    g.addColorStop(0.48, a);
    g.addColorStop(1, b);
    for (let j = 40; j >= 0; j -= 4) {
      c.strokeStyle = '#09245a';
      c.lineWidth = 48;
      c.strokeText(s, 0, j);
    }
    for (let j = 26; j >= 0; j -= 3) {
      c.strokeStyle = j > 6 ? base : edge;
      c.lineWidth = 29;
      c.strokeText(s, 0, j);
    }
    c.fillStyle = g;
    c.fillText(s, 0, 0);
    c.restore();
  }
  word(
    'MERRY',
    488,
    277,
    293,
    756,
    -0.082,
    '#ff5350',
    '#e6002d',
    '#fffbea',
    '#a60c2a',
  );
  word(
    'SNOWBALLZ',
    484,
    490,
    237,
    876,
    -0.08,
    '#ffffff',
    '#9de5ff',
    '#2074ca',
    '#16449a',
  );
  word(
    '2',
    1042,
    451,
    460,
    223,
    0.115,
    '#ffef66',
    '#ff9700',
    '#fff9cc',
    '#e75a12',
  );
  for (const [x, y, r] of [
    [105, 148, 35],
    [852, 64, 30],
    [72, 308, 19],
    [912, 501, 24],
    [562, 42, 15],
  ]) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#ffe460';
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      let t = (i * Math.PI) / 4,
        d = i % 2 ? r * 0.34 : r;
      c.lineTo(d * Math.cos(t), d * 1.3 * Math.sin(t));
    }
    c.fill();
    c.restore();
  }
}
