import { TestBed } from '@angular/core/testing';

import { FILESYSTEM } from './native';
import { PdbStoreService, PdbUnavailableError } from './pdb-store.service';

const pdb = 'ATOM      1  CA  GLY A   1      11.104  13.207  10.000  1.00  0.00           C\n';

describe('PdbStoreService', () => {
  let service: PdbStoreService;

  let readFile: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    readFile = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: FILESYSTEM, useValue: { readFile } }] });
    service = TestBed.inject(PdbStoreService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns a downloaded structure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(pdb)));
    expect(await service.download('1crn')).toBe(pdb);
  });

  it('rejects a response that is not a structure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html></html>')));
    await expect(service.download('1crn')).rejects.toThrow();
  });

  it('tells a missing entry from a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    await expect(service.download('zzzz')).rejects.toBeInstanceOf(PdbUnavailableError);
  });

  it('reads nothing when there is no usable copy', async () => {
    const read = readFile.mockRejectedValueOnce(new Error('missing'));
    expect(await service.read('1crn')).toBeNull();
    read.mockResolvedValueOnce({ data: 'garbage' });
    expect(await service.read('1crn')).toBeNull();
    read.mockResolvedValueOnce({ data: pdb });
    expect(await service.read('1crn')).toBe(pdb);
  });
});
