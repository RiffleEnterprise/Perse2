import { TestBed } from '@angular/core/testing';
import { Storage } from '@ionic/storage-angular';

import { FavoriteService } from './favorite.service';

describe('FavoriteService', () => {
  let service: FavoriteService;
  let saved: unknown[] | null;
  const favorite = { id: '4ubb', title: 'T', desc: 'D' };

  beforeEach(async () => {
    saved = null;
    const store = { get: async () => saved, set: async (_key: string, value: unknown[]) => { saved = value; } };
    TestBed.configureTestingModule({
      providers: [{ provide: Storage, useValue: { create: async () => store } }],
    });
    service = TestBed.inject(FavoriteService);
    await new Promise(resolve => setTimeout(resolve));
  });

  it('starts with an empty list', () => {
    expect(service.getFavorites()).toEqual([]);
  });

  it('adds and removes a favorite', () => {
    service.addFavorite(favorite);
    expect(service.isFavorite({ ...favorite })).toBe(true);
    expect(saved.length).toBe(1);
    service.removeFavorite({ ...favorite });
    expect(service.getFavorites()).toEqual([]);
  });
});
