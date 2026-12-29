import { hasBackbone, isPdbText, pdbTitle } from './pdb-file';

const atom = 'ATOM      1  CA  GLY A   1      11.104  13.207  10.000  1.00  0.00           C';

describe('pdb file checks', () => {
  it('accepts atoms with coordinates', () => {
    expect(isPdbText(`TITLE     X\n${atom}\nEND\n`)).toBe(true);
  });

  it('rejects other content', () => {
    expect(isPdbText('')).toBe(false);
    expect(isPdbText('<html>Sign in to Wi-Fi</html>')).toBe(false);
    expect(isPdbText(`${atom}\nATOM      2  C   GLY A   1      broken`)).toBe(false);
  });

  it('joins the title records', () => {
    expect(pdbTitle('TITLE     A LONG\r\nTITLE    2 TITLE  \r\n')).toBe('A LONG TITLE');
    expect(pdbTitle(atom)).toBe('');
  });

  it('knows whether there is a chain to draw', () => {
    expect(hasBackbone(atom)).toBe(true);
    expect(hasBackbone(atom.replace(' CA ', ' O1 '))).toBe(false);
  });
});
