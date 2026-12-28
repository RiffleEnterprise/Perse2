import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IonicModule } from '@ionic/angular/lazy';

import { TabsPageModule } from './tabs.module';
import { TabsPage } from './tabs.page';

describe('TabsPage', () => {
  it('shows the search and favorites tabs', async () => {
    await TestBed.configureTestingModule({
      imports: [IonicModule.forRoot(), TabsPageModule],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(TabsPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('ion-tab-button').length).toBe(2);
  });
});
