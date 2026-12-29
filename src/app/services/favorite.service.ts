import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { PdbStoreService } from './pdb-store.service';

//favorite takes id string instead of pdb interface

@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  _storage
  favorites
  /** Resolves once the saved favorites have been read. */
  readonly ready: Promise<void>
  // file operations on one structure run in the order they were asked for
  private fileQueue = new Map<string, Promise<void>>()

  constructor(private storage:Storage, private pdbStore:PdbStoreService) {
    this.ready = this.init();
    window.addEventListener('online', () => this.backfill())
  }

  async init() {
    // If using, define drivers here: await this.storage.defineDriver(/*...*/);
    const storage = await this.storage.create();
    this._storage = storage;
    await this.loadData()
    // not awaited: the list is usable while the copies download
    this.backfill()
  }

  /** Downloads a copy of every favorite that does not have one yet. */
  async backfill(){
    for(const favorite of [...(this.favorites || [])]){
      await this.saveLocalCopy(favorite.id)
    }
  }

  /** Keeps a copy of a favorite on the device. Pass the text if it is already downloaded. */
  saveLocalCopy(id:string, text?:string):Promise<void>{
    return this.queue(id, async () => {
      if(!this.favoritesContains({id}) || await this.pdbStore.read(id) !== null){
        return
      }
      await this.pdbStore.save(id, text ?? await this.pdbStore.download(id))
    })
  }

  private queue(id:string, operation:() => Promise<void>):Promise<void>{
    const key = id.toUpperCase()
    const next = (this.fileQueue.get(key) ?? Promise.resolve())
      .then(operation)
      // offline or out of space: backfill tries again later
      .catch(error => console.log(error))
    this.fileQueue.set(key, next)
    return next
  }

  getFavorites(){
    return this.favorites
  }

  favoritesContains(favorite){
    // by id only: the title and description are not known until the structure has downloaded
    return ((this.favorites || []).some(elm => elm.id === favorite.id))
  }

  async loadData(){
    this.favorites = await this._storage.get('favorites')
    if(this.favorites == null){
      await this._storage.set('favorites',[])
      this.favorites = []
    }
  }
  isFavorite(query):boolean{
    return this.favoritesContains(query)
  }

  addFavorite(favorite, text?:string):Promise<void>{

    if(!this.favoritesContains(favorite)){
      this.favorites.push(favorite)
      this._storage.set('favorites',this.favorites)
    }
    console.log(this.favorites)
    return this.saveLocalCopy(favorite.id, text)
  }

  removeFavorite(favorite):Promise<void>{
    console.log(this.favoritesContains(favorite))
    if(this.favoritesContains(favorite)){
      console.log(favorite.title)
      this.favorites = this.favorites.filter(function(el) { return el.id != favorite.id;});
      }
    this._storage.set('favorites',this.favorites)
    return this.queue(favorite.id, async () => {
      // ids differ only by case between the default structure and search results
      const id = favorite.id.toUpperCase()
      if(!this.favorites.some(el => el.id.toUpperCase() === id)){
        await this.pdbStore.remove(favorite.id)
      }
    })
  }
}
