"use client";

/*
  Draws the December contest standings onto Max's board image
  (public/contest/board.png: the master with the date and table text taken
  out). Same layout as the master: 14 rows -- rank / rep / points / deals /
  dials / talk -- first place on the gold row, and the date line under the title.
*/
const ROWS: [number, number][] = [[287, 332], [335, 377], [380, 423], [426, 466], [469, 508], [510, 551], [554, 594], [597, 635], [638, 676], [679, 719], [721, 760], [763, 802], [806, 845], [848, 891]];
const COLS: [number, number][] = [[31, 176], [179, 636], [639, 845], [847, 1046], [1049, 1252], [1256, 1507]];
export const BOARD_ROWS = ROWS.length;
const CREAM = "#f7f0da";
const NAVY = "#0b1230";

export type BoardRow = { name: string; pts: string; dials: string; talk: string; deals: string };

let fontReady: Promise<void> | null = null;
function loadFont() {
  fontReady ??= new FontFace("ContestSans", "url(/contest/montserrat-800.woff2)", { weight: "800" }).load().then((f) => {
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
      g.font = `800 ${s}px ContestSans`;
      if (g.measureText(t).width <= max) break;
      s -= 2;
    } while (s > 20);
  };
  const shadow = (on: boolean) => {
    g.shadowColor = on ? "rgba(0,0,0,0.85)" : "transparent";
    g.shadowBlur = on ? 4 : 0;
    g.shadowOffsetX = on ? 2 : 0;
    g.shadowOffsetY = on ? 2 : 0;
  };
  rows.slice(0, ROWS.length).forEach((r, i) => {
    const [y0, y1] = ROWS[i];
    const cy = (y0 + y1) / 2 + 2;
    // First place sits on the gold row: dark text, no shadow.
    g.fillStyle = i === 0 ? NAVY : CREAM;
    shadow(i !== 0);
    [String(i + 1), r.name, r.pts, r.deals, r.dials, r.talk].forEach((v, j) => {
      const [x0, x1] = COLS[j];
      fit(v, 34, x1 - x0 - 34);
      if (j === 1) {
        g.textAlign = "left";
        g.fillText(v, x0 + 26, cy);
      } else {
        g.textAlign = "center";
        g.fillText(v, (x0 + x1) / 2, cy);
      }
    });
  });
  g.fillStyle = CREAM;
  shadow(true);
  g.textAlign = "center";
  fit(date, 32, 700);
  g.fillText(date, 768, 117);
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Couldn't make the image."))), "image/png"));
}
