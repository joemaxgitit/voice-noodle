"use client";

/*
  Draws the December contest standings onto Max's board image
  (public/contest/board.png: the master with the date and table text taken
  out). Same layout as the master: top 10, rank / rep / pts / dials / talk /
  deals, and the date line under the title.
*/
const ROWS: [number, number][] = [[302, 368], [371, 436], [439, 502], [505, 567], [569, 629], [631, 690], [693, 751], [754, 815], [818, 879], [882, 950]];
const COLS: [number, number][] = [[27, 218], [222, 699], [703, 860], [864, 1049], [1053, 1305], [1309, 1506]];
const CREAM = "#f6ecd4";

export type BoardRow = { name: string; pts: string; dials: string; talk: string; deals: string };

let fontReady: Promise<void> | null = null;
function loadFont() {
  fontReady ??= new FontFace("ContestSlab", "url(/contest/bitter-800.woff2)", { weight: "800" }).load().then((f) => {
    document.fonts.add(f);
  });
  return fontReady;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((ok, bad) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => bad(new Error("Couldn't load the board image."));
    i.src = src;
  });
}

export async function drawBoard(date: string, rows: BoardRow[]): Promise<Blob> {
  const [img] = await Promise.all([loadImage("/contest/board.png"), loadFont()]);
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  g.fillStyle = CREAM;
  g.textBaseline = "middle";
  g.shadowColor = "rgba(0,0,0,0.85)";
  g.shadowBlur = 4;
  g.shadowOffsetX = 2;
  g.shadowOffsetY = 3;
  const fit = (t: string, size: number, max: number) => {
    let s = size;
    do {
      g.font = `800 ${s}px ContestSlab`;
      if (g.measureText(t).width <= max) break;
      s -= 2;
    } while (s > 20);
  };
  rows.slice(0, 10).forEach((r, i) => {
    const [y0, y1] = ROWS[i];
    const cy = (y0 + y1) / 2 + 2;
    [String(i + 1), r.name, r.pts, r.dials, r.talk, r.deals].forEach((v, j) => {
      const [x0, x1] = COLS[j];
      fit(v, 52, x1 - x0 - 30);
      if (j === 1) {
        g.textAlign = "left";
        g.fillText(v, x0 + 24, cy);
      } else {
        g.textAlign = "center";
        g.fillText(v, (x0 + x1) / 2, cy);
      }
    });
  });
  g.textAlign = "center";
  fit(date, 40, 440);
  g.fillText(date, 768, 90);
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Couldn't make the image."))), "image/png"));
}
