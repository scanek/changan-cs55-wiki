export interface FuseHotspot {
  code: string;
  x: number; // left % (0..100)
  y: number; // top % (0..100)
  w: number; // width %
  h: number; // height %
}

function buildCabinHotspots(): FuseHotspot[] {
  const list: FuseHotspot[] = [];
  // Col 1: DF01..DF09 (x=33.05, w=4.60, y starts at 21.85, step=2.57)
  // Actually let's use exact row Y positions observed from pixel bboxes:
  const rowY = [21.85, 24.47, 27.03, 29.55, 32.20, 34.90, 37.50, 40.00, 42.60];
  const h = 1.92;
  const w = 4.60;

  // Col 1: DF01..DF09 (all 9 rows) -> only DF01..DF08, DF10..DF14, etc. in fuseBoxesData, let's map all active ones
  const col1X = 33.05;
  for (let i = 0; i < 9; i++) {
    list.push({ code: `DF${String(i + 1).padStart(2, '0')}`, x: col1X, y: rowY[i], w, h });
  }
  // Col 2: DF10..DF18
  const col2X = 41.53;
  for (let i = 0; i < 9; i++) {
    list.push({ code: `DF${String(i + 10).padStart(2, '0')}`, x: col2X, y: rowY[i], w, h });
  }
  // Col 3: DF19..DF26 (starts at row index 1: y=24.47)
  const col3X = 50.48;
  for (let i = 0; i < 8; i++) {
    list.push({ code: `DF${String(i + 19).padStart(2, '0')}`, x: col3X, y: rowY[i + 1], w, h });
  }
  // Col 4: DF27..DF34 (starts at row index 1: y=24.47)
  const col4X = 59.08;
  for (let i = 0; i < 8; i++) {
    list.push({ code: `DF${String(i + 27).padStart(2, '0')}`, x: col4X, y: rowY[i + 1], w, h });
  }
  // Col 5: DF35..DF43 (starts at row index 0: y=21.85)
  const col5X = 67.95;
  for (let i = 0; i < 9; i++) {
    list.push({ code: `DF${String(i + 35).padStart(2, '0')}`, x: col5X, y: rowY[i], w, h });
  }
  // Col 6: DF44..DF52 (starts at row index 0: y=21.85)
  const col6X = 76.39;
  for (let i = 0; i < 9; i++) {
    list.push({ code: `DF${String(i + 44).padStart(2, '0')}`, x: col6X, y: rowY[i], w, h });
  }

  // Maxi fuses & Relays in Cabin P01
  list.push(
    { code: 'SB15', x: 72.64, y: 46.11, w: 6.78, h: 4.11 },
    { code: 'SB16', x: 72.64, y: 50.47, w: 6.78, h: 4.11 },
    { code: 'DR05', x: 52.30, y: 46.20, w: 15.80, h: 12.20 },
    { code: 'DR03', x: 42.49, y: 60.91, w: 12.11, h: 4.70 },
    { code: 'DR04', x: 42.74, y: 66.47, w: 12.11, h: 4.79 }
  );

  return list;
}

function buildUnderhoodHotspots(): FuseHotspot[] {
  const list: FuseHotspot[] = [];

  // EF20..EF11 (left column, top-down) and EF10..EF01 (right column, top-down)
  const efLeftStart = 27.95;
  const efStep = 1.64;
  for (let i = 0; i < 10; i++) {
    const y = Number((efLeftStart + i * efStep).toFixed(2));
    list.push({ code: `EF${String(20 - i).padStart(2, '0')}`, x: 23.58, y, w: 4.53, h: 1.50 });
    list.push({ code: `EF${String(10 - i).padStart(2, '0')}`, x: 28.49, y, w: 4.53, h: 1.50 });
  }

  // SB14..SB08 (left) and SB07..SB01 (right)
  const sbY = [50.95, 54.87, 58.80, 62.60, 66.53, 70.44, 74.27];
  for (let i = 0; i < 7; i++) {
    list.push({ code: `SB${String(14 - i).padStart(2, '0')}`, x: 22.40, y: sbY[i], w: 5.60, h: 2.80 });
    list.push({ code: `SB${String(7 - i).padStart(2, '0')}`, x: 28.38, y: sbY[i], w: 5.55, h: 2.80 });
  }

  // Middle EF36..EF21 column (x=60.28, top=34.73, bottom=59.27, 16 items -> step 1.636)
  for (let i = 0; i < 16; i++) {
    const y = Number((34.73 + i * 1.636).toFixed(2));
    list.push({ code: `EF${String(36 - i).padStart(2, '0')}`, x: 60.28, y, w: 4.53, h: 1.50 });
  }

  // Relays ER02..ER19
  list.push(
    { code: 'ER19', x: 36.79, y: 26.60, w: 6.60, h: 3.73 },
    { code: 'ER18', x: 36.70, y: 31.07, w: 6.60, h: 3.67 },
    { code: 'ER17', x: 36.60, y: 37.93, w: 6.60, h: 3.73 },
    { code: 'ER16', x: 36.42, y: 42.73, w: 6.51, h: 3.60 },
    { code: 'ER15', x: 36.32, y: 47.07, w: 6.60, h: 3.67 },
    { code: 'ER14', x: 36.32, y: 51.53, w: 6.51, h: 3.67 },
    { code: 'ER13', x: 36.23, y: 56.07, w: 6.51, h: 3.67 },
    { code: 'ER08', x: 59.62, y: 25.80, w: 6.60, h: 3.73 },
    { code: 'ER07', x: 59.91, y: 65.33, w: 5.28, h: 4.80 },
    { code: 'ER06', x: 67.92, y: 26.93, w: 6.89, h: 3.93 },
    { code: 'ER05', x: 67.92, y: 31.33, w: 6.89, h: 3.93 },
    { code: 'ER04', x: 67.83, y: 35.80, w: 6.89, h: 3.93 },
    { code: 'ER03', x: 68.21, y: 47.73, w: 8.02, h: 5.40 },
    { code: 'ER02', x: 68.11, y: 55.47, w: 7.92, h: 5.40 }
  );

  return list;
}

const BATTERY_HOTSPOTS: FuseHotspot[] = [
  { code: 'MF05', x: 59.5, y: 15.6, w: 7.4, h: 3.1 },
  { code: 'MF04', x: 59.5, y: 19.3, w: 7.4, h: 3.1 },
  { code: 'MF03', x: 59.5, y: 22.8, w: 7.4, h: 3.1 },
  { code: 'MF02', x: 59.5, y: 26.2, w: 7.4, h: 3.1 },
  { code: 'MF07', x: 52.3, y: 24.9, w: 6.2, h: 4.0 },
  { code: 'MF06', x: 34.0, y: 25.0, w: 9.5, h: 5.8 },
];

export const FUSE_BOX_HOTSPOTS: Record<string, FuseHotspot[]> = {
  cabin_p01: buildCabinHotspots(),
  underhood_c09: buildUnderhoodHotspots(),
  battery_c08: BATTERY_HOTSPOTS,
};
