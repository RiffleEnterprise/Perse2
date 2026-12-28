import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { FavoriteService } from '../services/favorite.service';
import { Tab2PageModule } from './tab2.module';
import { Tab2Page } from './tab2.page';

describe('Tab2Page', () => {
  let fixture: ComponentFixture<Tab2Page>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), Tab2PageModule],
      providers: [provideRouter([]), { provide: FavoriteService, useValue: { getFavorites: () => [] } }],
    }).compileComponents();
    fixture = TestBed.createComponent(Tab2Page);
  });

  it('shows the empty state without favorites', () => {
    fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    expect(fixture.componentInstance.empty).toBe(true);
    expect(fixture.nativeElement.querySelector('app-explore-container')).toBeTruthy();
  });
});
