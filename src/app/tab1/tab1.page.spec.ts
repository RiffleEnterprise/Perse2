import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Storage } from '@ionic/storage-angular';
import pv, { Structure, Viewer } from 'bio-pv/bio-pv.min';

import { OpenFileService } from '../services/open-file.service';
import { PdbStoreService } from '../services/pdb-store.service';
import { Tab1PageModule } from './tab1.module';
import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;
  let viewer: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    // jsdom has no WebGL
    viewer = Object.fromEntries(
      ['clear', 'cartoon', 'lines', 'ballsAndSticks', 'centerOn', 'autoZoom', 'setZoom', 'requestRedraw']
        .map(name => [name, vi.fn()]));
    vi.spyOn(pv, 'Viewer').mockReturnValue(viewer as unknown as Viewer);
    const store = { get: async () => [], set: async () => undefined };
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), Tab1PageModule],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: Storage, useValue: { create: async () => store } },
        { provide: PdbStoreService, useValue: { read: async () => null, remove: async () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Tab1Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => vi.restoreAllMocks());

  it('creates the protein viewer', () => {
    expect(pv.Viewer).toHaveBeenCalled();
  });

  it('switches representation', () => {
    component.structure = {} as Structure;
    component.lines();
    expect(viewer.lines).toHaveBeenCalledWith('structure', component.structure);
  });

  it('strips the record name from PDB header lines', () => {
    expect(component.cleanPDBInfo('TITLE     CRAMBIN  ')).toBe('CRAMBIN ');
  });

  it('shows an opened file, then returns to the previous structure', () => {
    const before = { select: vi.fn() } as unknown as Structure;
    const file = { select: vi.fn() } as unknown as Structure;
    component.structure = before;
    component.structureTitle = 'RCSB entry';
    component.loadedId = component.structureId;
    const openFile = TestBed.inject(OpenFileService);
    const buttons = () => [...fixture.nativeElement.querySelectorAll('ion-button')]
      .map((button: HTMLElement) => button.getAttribute('aria-label') ?? button.textContent.trim());

    openFile.current.next({ fileName: 'a.pdb', title: 'Local', structure: file, hasBackbone: true });
    fixture.changeDetectorRef.detectChanges();
    expect(component.structure).toBe(file);
    expect(viewer['autoZoom']).toHaveBeenCalled();
    expect(buttons()).toContain('Close file');
    expect(buttons()).not.toContain('Add to favorites');
    expect(buttons()).not.toContain('Next result');

    component.closeFile();
    fixture.changeDetectorRef.detectChanges();
    expect(component.structure).toBe(before);
    expect(component.structureTitle).toBe('RCSB entry');
    expect(viewer['setZoom']).toHaveBeenCalledWith(50);
    expect(buttons()).toContain('Add to favorites');
    expect(buttons()).toContain('Next result');
  });
});
