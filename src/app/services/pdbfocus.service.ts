import { Injectable } from '@angular/core';
@Injectable({
  providedIn: 'root'
})
export class PdbfocusService {
  structureId = '4ubb';

  setFocus(pdb){
    this.structureId = pdb
  }

  getFocus(){
    return this.structureId
  }
}
