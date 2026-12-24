/* ============================================================
 * Img: the path-traced sprites in src/img (rendered with _kit) and cached
 * colour variants of the neutral ones.
 * ============================================================ */
const Img = {
  m: {}, t: {},
  load(names) {
    return Promise.all(names.map((n) => new Promise((ok) => {
      const i = new Image(); let done = false; const fin = () => { if (!done) { done = true; ok(); } };
      i.onload = () => { this.m[n] = i; fin(); }; i.onerror = fin; i.src = 'img/' + n + '.webp'; setTimeout(fin, 9000);
    })));
  },
  get(n) { return this.m[n]; },
  /** Neutral sprite multiplied by [r,g,b]; extra(g, w, h) may paint patterns on it before the light is applied. */
  tint(n, rgb, key = '', extra = null) {
    const im = this.m[n]; if (!im) return null;
    const k = n + (rgb.map((v) => v | 0)) + key; if (this.t[k]) return this.t[k];
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
    g.fillStyle = `rgb(${rgb.map((v) => Math.max(0, Math.min(255, v | 0)))})`; g.fillRect(0, 0, c.width, c.height);
    if (extra) extra(g, c.width, c.height);
    g.globalCompositeOperation = 'multiply'; g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
    return (this.t[k] = c);
  },
  /** Draws sprite n (or a canvas) so that its centre is at cx,cy with size w x h. */
  at(g, n, cx, cy, w, h) { const im = typeof n === 'string' ? this.m[n] : n; if (im) g.drawImage(im, cx - w / 2, cy - h / 2, w, h); },
};
