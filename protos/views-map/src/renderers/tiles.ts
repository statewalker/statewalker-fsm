// PROTOTYPE - throwaway. Offline map tiles: a Leaflet GridLayer drawing a light coordinate grid
// with labels on canvas (no network).

import L from "leaflet";

export function gridTiles(): L.GridLayer {
  const layer = new L.GridLayer({ tileSize: 256 });
  (layer as unknown as { createTile(c: L.Coords): HTMLElement }).createTile = function (
    this: L.GridLayer,
    coords: L.Coords,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const map = (this as unknown as { _map: L.Map })._map;
    if (!ctx || !map) return canvas;
    const shade = (coords.x + coords.y) % 2 === 0 ? "#eef4ea" : "#e6efe2";
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#c9d6c3";
    ctx.lineWidth = 1;
    for (let i = 64; i < 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i + 0.5, 0);
      ctx.lineTo(i + 0.5, 256);
      ctx.moveTo(0, i + 0.5);
      ctx.lineTo(256, i + 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = "#8fa889";
    ctx.strokeRect(0.5, 0.5, 256, 256);
    const nw = map.unproject(L.point(coords.x * 256, coords.y * 256), coords.z);
    ctx.fillStyle = "#5d7457";
    ctx.font = "11px sans-serif";
    ctx.fillText(`${nw.lat.toFixed(2)}°, ${nw.lng.toFixed(2)}°`, 5, 14);
    ctx.fillStyle = "#9bb095";
    ctx.fillText(`z${coords.z} ${coords.x}/${coords.y}`, 5, 250);
    return canvas;
  };
  return layer;
}
