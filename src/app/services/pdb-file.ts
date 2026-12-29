/** Largest .pdb file the app will open. The PDB format tops out around 100,000 atoms (about 8 MB). */
export const MAX_PDB_BYTES = 10 * 1024 * 1024;

/** True if the text has atoms and every atom record has readable coordinates. */
export function isPdbText(text: string): boolean {
  let atoms = 0;
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (!line.startsWith('ATOM  ') && !line.startsWith('HETATM')) {
      continue;
    }
    const coordinates = [30, 38, 46].map(start => parseFloat(line.substring(start, start + 8)));
    if (!coordinates.every(Number.isFinite)) {
      return false;
    }
    atoms++;
  }
  return atoms > 0;
}

/** The text of the TITLE records, or an empty string. */
export function pdbTitle(text: string): string {
  return text.split(/\r\n|\r|\n/)
    .filter(line => line.startsWith('TITLE '))
    .map(line => line.substring(10, 80).trim())
    .join(' ')
    .trim();
}

/** Whether there is a protein or nucleic acid chain that a cartoon can be drawn from. */
export function hasBackbone(text: string): boolean {
  return /^ATOM {2}.{6}(?: CA | P {2})/m.test(text);
}
