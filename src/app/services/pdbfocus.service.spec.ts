import { TestBed } from '@angular/core/testing';

import { PdbfocusService } from './pdbfocus.service';

describe('PdbfocusService', () => {
  it('remembers the focused structure', () => {
    const service = TestBed.inject(PdbfocusService);
    expect(service.getFocus()).toBe('4ubb');
    service.setFocus('1crn');
    expect(service.getFocus()).toBe('1crn');
  });
});
