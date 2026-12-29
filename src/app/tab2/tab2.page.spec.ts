import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { AdConsentService } from '../services/ad-consent.service';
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

  it('offers Privacy Choices only where it is required, and opens the consent options', () => {
    const buttons = () => Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('ion-header ion-button'));
    const labels = () => buttons().map(b => b.textContent.trim());
    fixture.detectChanges();
    expect(labels()).toEqual(['Privacy Policy']);
    const consent = TestBed.inject(AdConsentService);
    let opened = false;
    consent.showPrivacyOptions = async () => { opened = true; };
    consent.privacyOptionsRequired = true;
    fixture.detectChanges();
    expect(labels()).toEqual(['Privacy Choices', 'Privacy Policy']);
    buttons()[0].click();
    expect(opened).toBe(true);
  });
});
