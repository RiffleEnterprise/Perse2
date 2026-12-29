import { TestBed } from '@angular/core/testing';

import { SHARE } from './native';
import { ShareService } from './share.service';

describe('ShareService', () => {
  let service: ShareService;
  const canvas = document.createElement('canvas');
  const request = { canvas, title: 'T', id: '4ubb', fileName: '4ubb' };

  let share: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    share = vi.fn(async () => ({}));
    TestBed.configureTestingModule({ providers: [{ provide: SHARE, useValue: { share } }] });
    service = TestBed.inject(ShareService);
  });

  afterEach(() => vi.restoreAllMocks());

  // jsdom has no canvas, so the 2D context is faked
  function pixels(value: number) {
    const context = { fillRect: vi.fn(), drawImage: vi.fn(), getImageData: () => ({ data: new Uint8ClampedArray(16).fill(value) }) };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,AAAA');
  }

  it('shares the RCSB link', async () => {
    pixels(0);
    await service.share(request);
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://www.rcsb.org/structure/4UBB' }));
  });

  it('refuses to share a blank picture', async () => {
    pixels(255);
    await expect(service.share(request)).rejects.toThrow('blank');
    expect(share).not.toHaveBeenCalled();
  });

  it('treats closing the share sheet as normal', async () => {
    pixels(0);
    share.mockRejectedValue(new Error('Share canceled'));
    await service.share(request);
  });
});
