// Minimal animated GIF encoder (GIF89a, global palette, LZW).

export class GifWriter {
  // palette: array of [r,g,b], at most 256 entries
  constructor(width, height, palette) {
    this.w = width;
    this.h = height;
    this.pal = palette.slice(0, 256);
    this.bytes = [];
    this.chunks = [];
    this.indexed = new Uint8Array(width * height);
    this.cache = new Int16Array(1 << 18).fill(-1);
    this.header();
  }

  byte(b) { this.bytes.push(b & 255); }
  word(w) { this.byte(w); this.byte(w >> 8); }
  flush() {
    if (this.bytes.length) {
      this.chunks.push(new Uint8Array(this.bytes));
      this.bytes = [];
    }
  }

  header() {
    for (const c of "GIF89a") this.byte(c.charCodeAt(0));
    this.word(this.w);
    this.word(this.h);
    this.byte(0xf7); // global colour table, 8 bits, 256 entries
    this.byte(0);
    this.byte(0);
    for (let i = 0; i < 256; i++) {
      const c = this.pal[i] || [0, 0, 0];
      this.byte(c[0]); this.byte(c[1]); this.byte(c[2]);
    }
    // loop forever
    this.byte(0x21); this.byte(0xff); this.byte(11);
    for (const c of "NETSCAPE2.0") this.byte(c.charCodeAt(0));
    this.byte(3); this.byte(1); this.word(0); this.byte(0);
  }

  nearest(r, g, b) {
    const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
    let idx = this.cache[key];
    if (idx >= 0) return idx;
    let best = 0, bd = 1e9;
    const p = this.pal;
    for (let i = 0; i < p.length; i++) {
      const dr = p[i][0] - r, dg = p[i][1] - g, db = p[i][2] - b;
      const d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
      if (d < bd) { bd = d; best = i; }
    }
    this.cache[key] = best;
    return best;
  }

  // rgba: Uint8ClampedArray from getImageData; delay in 1/100 s
  addFrame(rgba, delay) {
    const ix = this.indexed;
    for (let i = 0, j = 0; i < ix.length; i++, j += 4) ix[i] = this.nearest(rgba[j], rgba[j + 1], rgba[j + 2]);
    this.byte(0x21); this.byte(0xf9); this.byte(4);
    this.byte(0); this.word(delay); this.byte(0); this.byte(0);
    this.byte(0x2c);
    this.word(0); this.word(0); this.word(this.w); this.word(this.h);
    this.byte(0);
    this.lzw(ix);
    this.flush();
  }

  lzw(data) {
    const minSize = 8;
    const clear = 1 << minSize, eoi = clear + 1;
    this.byte(minSize);
    const out = [];
    let block = [];
    let acc = 0, nbits = 0;
    const emit = (code, size) => {
      acc |= code << nbits;
      nbits += size;
      while (nbits >= 8) {
        block.push(acc & 255);
        acc >>>= 8;
        nbits -= 8;
        if (block.length === 255) { out.push(255, ...block); block = []; }
      }
    };
    // dictionary: open-addressed hash of (prefix << 8 | byte) -> code
    const HSIZE = 5003;
    const hkeys = new Int32Array(HSIZE);
    const hvals = new Int16Array(HSIZE);
    let size = minSize + 1, next = eoi + 1;
    const reset = () => { hkeys.fill(-1); size = minSize + 1; next = eoi + 1; };
    reset();
    emit(clear, size);
    let prefix = data[0];
    for (let i = 1; i < data.length; i++) {
      const k = data[i];
      const key = (prefix << 8) | k;
      let h = (key * 31) % HSIZE;
      let found = -1;
      while (hkeys[h] !== -1) {
        if (hkeys[h] === key) { found = hvals[h]; break; }
        h = (h + 1) % HSIZE;
      }
      if (found >= 0) { prefix = found; continue; }
      emit(prefix, size);
      if (next < 4096) {
        hkeys[h] = key; hvals[h] = next++;
        if (next > (1 << size) && size < 12) size++;
      } else {
        emit(clear, size);
        reset();
      }
      prefix = k;
    }
    emit(prefix, size);
    emit(eoi, size);
    if (nbits > 0) block.push(acc & 255);
    if (block.length) out.push(block.length, ...block);
    out.push(0);
    for (const b of out) this.byte(b);
  }

  finish() {
    this.byte(0x3b);
    this.flush();
    return new Blob(this.chunks, { type: "image/gif" });
  }
}
