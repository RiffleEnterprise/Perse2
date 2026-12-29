import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular/lazy';

import { FILESYSTEM } from './native';
import { OpenFileService } from './open-file.service';

const pdb = 'TITLE     MY PEPTIDE\nATOM      1  CA  GLY A   1      11.104  13.207  10.000  1.00  0.00           C\n';

describe('OpenFileService', () => {
  let service: OpenFileService;
  let create: ReturnType<typeof vi.fn>;
  const url = 'file:///var/mobile/Documents/Inbox/my%20file.pdb';

  let filesystem: Record<'stat' | 'readFile' | 'deleteFile', ReturnType<typeof vi.fn>>;

  beforeEach(() => {
    filesystem = {
      stat: vi.fn(async () => ({ size: pdb.length })),
      readFile: vi.fn(async () => ({ data: pdb })),
      deleteFile: vi.fn(async () => undefined),
    };
    create = vi.fn(async () => ({ present: async () => undefined }));
    TestBed.configureTestingModule({
      providers: [
        { provide: AlertController, useValue: { create } },
        { provide: FILESYSTEM, useValue: filesystem },
        { provide: Router, useValue: { navigate: async () => true } },
      ],
    });
    service = TestBed.inject(OpenFileService);
  });

  it('publishes a readable file and deletes the inbox copy', async () => {
    await service.open(url);
    expect(service.current.value).toMatchObject({ fileName: 'my file.pdb', title: 'MY PEPTIDE', hasBackbone: true });
    expect(filesystem.deleteFile).toHaveBeenCalledWith({ path: url });
    expect(create).not.toHaveBeenCalled();
  });

  it('alerts instead of opening a file that is too large', async () => {
    filesystem.stat.mockResolvedValue({ size: 50 * 1024 * 1024 });
    await service.open(url);
    expect(filesystem.readFile).not.toHaveBeenCalled();
    expect(create.mock.calls[0][0].message).toContain('too large');
    expect(service.current.value).toBeNull();
  });

  it('alerts when the file cannot be parsed', async () => {
    filesystem.readFile.mockResolvedValue({ data: 'not a structure' });
    await service.open(url);
    expect(create.mock.calls[0][0].message).toContain('not a readable PDB file');
    expect(service.current.value).toBeNull();
  });

  it('ignores other links', async () => {
    await service.open('https://example.com/a.pdb');
    expect(filesystem.readFile).not.toHaveBeenCalled();
  });
});
