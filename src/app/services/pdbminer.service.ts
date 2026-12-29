import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { RcsbSearchResponse } from './rcsb';

@Injectable({
  providedIn: 'root'
})
export class PdbminerService {
  activeRepsonse;

  constructor(private http: HttpClient) { }

  /** Resolves null when nothing matches (RCSB answers 204); rejects if the search fails. */
  lookFor(text) {
    return firstValueFrom(this.http.get<RcsbSearchResponse>('https://search.rcsb.org/rcsbsearch/v2/query', {
      params: {
        json: JSON.stringify({
          return_type: 'entry',
          query: {
            type: 'terminal',
            service: 'full_text',
            parameters: { value: text }
          }
        })
      }
    }));
  }
}
