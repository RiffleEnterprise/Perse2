import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { PdbminerService } from './pdbminer.service';

describe('PdbminerService', () => {
  it('runs a full text search against RCSB', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const result = TestBed.inject(PdbminerService).lookFor('insulin');
    const req = TestBed.inject(HttpTestingController)
      .expectOne(r => r.url === 'https://search.rcsb.org/rcsbsearch/v2/query');
    expect(JSON.parse(req.request.params.get('json')).query.parameters.value).toBe('insulin');
    req.flush({ result_set: [{ identifier: '1ZNI' }] });
    expect(await result).toEqual({ result_set: [{ identifier: '1ZNI' }] });
  });
});
