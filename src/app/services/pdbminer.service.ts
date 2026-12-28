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

  async lookFor(text) {
    try {
      console.log('text = ' + text);
      return await firstValueFrom(this.http.get<RcsbSearchResponse>('https://search.rcsb.org/rcsbsearch/v2/query', {
        params: {
          json: JSON.stringify(
            {
              return_type: 'entry',
              query: {
                type: 'terminal',
                service: 'full_text',
                parameters: {
                  value: text
                }
              }
            })
        }
      }));
    }
    catch {
      console.log('here');
    }
  }
}



