import { TestBed } from '@angular/core/testing';
import { Storage } from '@ionic/storage-angular';

import { FavoriteService } from './favorite.service';
import { PdbStoreService } from './pdb-store.service';

describe('FavoriteService', () => {
  let saved: { id: string; title: string; desc: string }[] | null;
  let files: Map<string, string>;
  let download: ReturnType<typeof vi.fn>;
  const favorite = { id: '4ubb', title: 'T', desc: 'D' };

  async function create() {
    const store = { get: async () => saved, set: async (_key: string, value: typeof saved) => { saved = value; } };
    const pdbStore = {
      read: async (id: string) => files.get(id) ?? null,
      save: async (id: string, text: string) => { files.set(id, text); },
      remove: async (id: string) => { files.delete(id); },
      download,
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: Storage, useValue: { create: async () => store } },
        { provide: PdbStoreService, useValue: pdbStore },
      ],
    });
    const service = TestBed.inject(FavoriteService);
    await service.ready;
    return service;
  }

  beforeEach(() => {
    saved = null;
    files = new Map();
    download = vi.fn(async (id: string) => `text of ${id}`);
  });

  it('starts with an empty list', async () => {
    expect((await create()).getFavorites()).toEqual([]);
  });

  it('keeps a copy while something is a favorite', async () => {
    const service = await create();
    await service.addFavorite(favorite, 'loaded text');
    expect(service.isFavorite({ ...favorite })).toBe(true);
    expect(saved.length).toBe(1);
    expect(files.get('4ubb')).toBe('loaded text');
    expect(download).not.toHaveBeenCalled();
    await service.removeFavorite({ ...favorite });
    expect(service.getFavorites()).toEqual([]);
    expect(files.size).toBe(0);
  });

  it('leaves no copy behind when removed while still downloading', async () => {
    const service = await create();
    service.addFavorite(favorite);
    await service.removeFavorite(favorite);
    expect(files.size).toBe(0);
  });

  it('downloads copies for favorites saved by an earlier version', async () => {
    saved = [favorite];
    const service = await create();
    await service.backfill();
    expect(files.get('4ubb')).toBe('text of 4ubb');
    expect(saved).toEqual([favorite]);
  });

  it('retries a failed download when the device comes back online', async () => {
    saved = [favorite];
    download.mockRejectedValueOnce(new Error('offline'));
    const service = await create();
    await service.backfill();
    files.clear();
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(files.has('4ubb')).toBe(true));
  });
});
