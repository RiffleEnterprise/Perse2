import { TestBed } from '@angular/core/testing';

import { ExploreContainerComponentModule } from './explore-container.module';
import { ExploreContainerComponent } from './explore-container.component';

describe('ExploreContainerComponent', () => {
  it('shows its name', async () => {
    await TestBed.configureTestingModule({ imports: [ExploreContainerComponentModule] }).compileComponents();
    const fixture = TestBed.createComponent(ExploreContainerComponent);
    fixture.componentRef.setInput('name', 'Empty');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('strong').textContent).toBe('Empty');
  });
});
