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

describe('PdbminerService failures', () => {
  function search() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const result = TestBed.inject(PdbminerService).lookFor('insulin');
    const req = TestBed.inject(HttpTestingController).expectOne(r => r.url.includes('rcsbsearch'));
    return { result, req };
  }

  it('resolves null when nothing matches', async () => {
    const { result, req } = search();
    req.flush(null, { status: 204, statusText: 'No Content' });
    expect(await result).toBeNull();
  });

  it('rejects when offline, so it is not reported as "not found"', async () => {
    const { result, req } = search();
    req.error(new ProgressEvent('error'));
    await expect(result).rejects.toMatchObject({ status: 0 });
  });
});
