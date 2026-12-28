// Ionic calls Zone's unpatched addEventListener when it finds one on <body>,
// but under jsdom the window object does not have it.
const zoneAdd = '__zone_symbol__addEventListener';
for (const target of [window, document] as any[]) {
  if (typeof target[zoneAdd] !== 'function') {
    target[zoneAdd] = target.addEventListener;
  }
}
