import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';
import { Storage } from '@ionic/storage-angular';
import pv, { Structure, Viewer } from 'bio-pv/bio-pv.min';

import { Tab1PageModule } from './tab1.module';
import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;
  let viewer: Record<'clear' | 'cartoon' | 'lines', ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    // jsdom has no WebGL
    viewer = { clear: vi.fn(), cartoon: vi.fn(), lines: vi.fn() };
    vi.spyOn(pv, 'Viewer').mockReturnValue(viewer as unknown as Viewer);
    const store = { get: async () => [], set: async () => undefined };
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), Tab1PageModule],
      providers: [provideRouter([]), provideHttpClient(), { provide: Storage, useValue: { create: async () => store } }],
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
});
