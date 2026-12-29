import { Component, HostListener, OnDestroy, OnInit, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { Platform } from '@ionic/angular/lazy';
import {PdbminerService} from '../services/pdbminer.service'
import {RcsbSearchResponse} from '../services/rcsb'
import {FavoriteService} from '../services/favorite.service'
import {PdbfocusService} from '../services/pdbfocus.service'
import {PdbStoreService, PdbUnavailableError} from '../services/pdb-store.service'
import {LocalStructure, OpenFileService} from '../services/open-file.service'
import {ShareService} from '../services/share.service'
import { Subscription } from 'rxjs';
import { AlertController } from '@ionic/angular/lazy';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import pv, { Structure, Viewer } from 'bio-pv/bio-pv.min';

// bio-pv's initial camera distance
const DEFAULT_ZOOM = 50

@Component({
    selector: 'app-tab1',
    templateUrl: 'tab1.page.html',
    styleUrls: ['tab1.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
/*
----The viewer to display molecules----
*/
export class Tab1Page implements OnInit, OnDestroy {
  @ViewChildren('searchText') searchText;
  //attributes for this page
  windownWidth: number;
  windowHeight: number;
  //all our pdb information
  structure:Structure;
  structureId = '4ubb';
  structureTitle;
  structureDesc;
  //used by protein viewer
  viewer:Viewer;
  //used for rcsb query
  searchQuery:string;
  results:RcsbSearchResponse
  //for cycling pdbs? (probably a better way to do this)
  currentPdb=1 ;
  totalPdbs=1;
  //keeps track if current protein is a favorite
  favorite:boolean;
  //keeps track if currently in loading mode
  loading = false;
  //for a fix for search bar
  popSearch = true;
  //the .pdb file on screen, when it is not an RCSB structure
  local:LocalStructure = null
  //id of the structure in structure/structureTitle, once it has loaded
  loadedId:string = null
  sharing = false
  private loadedText:string
  private loadSequence = 0
  //what was on screen before a file was opened
  private beforeFile:{ structure:Structure, title, desc }
  private openFileSubscription:Subscription
  constructor(
    private favoriteService:FavoriteService, 
    private pdbminer:PdbminerService,
    private platform:Platform,
    private pdbFocusService:PdbfocusService,
    private alertController: AlertController,
    private pdbStore:PdbStoreService,
    private openFile:OpenFileService,
    private shareService:ShareService
    ){}
  
  ngOnInit(){
    let outlineBool = true
    if(this.platform.is('ipad')){
      outlineBool = false
    }
    this.windowHeight = this.platform.height()
    this.windownWidth = this.platform.width()
    this.viewer = pv.Viewer(document.getElementById('viewer'), 
    { quality : 'high', width: this.windownWidth, height : this.windowHeight-this.windowHeight*0.07,
      antialias : true, outline : outlineBool});
    this.openFileSubscription = this.openFile.current.subscribe(file => {
      if(file){
        this._showFile(file)
      }
      else if(this.local){
        this._leaveFile()
      }
    })
  }

  // the 3D viewer has a fixed pixel size, so follow rotation. Only width changes
  // count: the keyboard changes the height and must not resize the viewer
  @HostListener('window:resize')
  onResize(){
    const width = this.platform.width()
    if(width === this.windownWidth){
      return
    }
    this.windownWidth = width
    this.windowHeight = this.platform.height()
    this.viewer.resize(width, this.windowHeight - this.windowHeight*0.07)
    if(this.local){
      this.viewer.autoZoom()
    }
    else{
      this._fitZoom()
    }
    this.viewer.requestRedraw()
  }

  ngOnDestroy(){
    this.openFileSubscription.unsubscribe()
  }

  closeFile(){
    this.openFile.close()
  }

  private _showFile(file:LocalStructure){
    if(!this.local){
      this.beforeFile = { structure: this.structure, title: this.structureTitle,
        desc: this.structureDesc }
    }
    // a download that is still running must not draw over the file
    this.loadSequence++
    this.loading = false
    this.local = file
    this.structure = file.structure
    this.structureTitle = file.title
    this.structureDesc = `Opened from ${file.fileName}`
    try{
      if(file.hasBackbone){
        this.preset()
      }
      else{
        this.ballsAndSticks()
        this.viewer.centerOn(this.structure)
      }
      this.viewer.autoZoom()
    }
    catch(error){
      console.log(error)
      this.closeFile()
      this.openFile.fail(`${file.fileName} could not be displayed.`)
    }
  }

  private _leaveFile(){
    const before = this.beforeFile
    this.local = null
    this.viewer.clear()
    // opening the file zoomed to fit it; go back to the viewer's starting zoom
    this.viewer.setZoom(DEFAULT_ZOOM)
    this.structure = before.structure
    this.structureTitle = before.title
    this.structureDesc = before.desc
    if(before.structure && this.loadedId === this.structureId){
      this.preset()
      this.viewer.requestRedraw()
    }
    else{
      this.requestPDB()
    }
  }

  async share(){
    if(this.sharing){
      return
    }
    this.sharing = true
    try{
      // draw the current view before reading the canvas back
      this.viewer.requestRedraw()
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const id = this.local ? undefined : this.loadedId
      await this.shareService.share({
        canvas: document.querySelector<HTMLCanvasElement>('#viewer canvas'),
        title: id ? `${this.structureTitle} (PDB ${id.toUpperCase()})` : this.structureTitle,
        id,
        fileName: id ?? this.local.fileName.replace(/\.[^.]*$/, '')
      })
    }
    catch(error){
      console.log(error)
      const alert = await this.alertController.create({
        header: 'Can\u2019t Share',
        message: 'The picture of this structure could not be shared.',
        buttons: ['OK']
      })
      await alert.present()
    }
    finally{
      this.sharing = false
    }
  }

  async ionViewWillEnter(){
    this.structureId = await this.pdbFocusService.getFocus()
    // an open file stays on screen across tab switches
    if(!this.local){
      await this.requestPDB()
    }
    await this.favoriteService.ready
    this._checkIfCurrentIsFavorite()
  }

  ionViewDidEnter(){
    this._checkIfCurrentIsFavorite()
  }

  async search(){
    this.loading = true
    if (Capacitor.isNativePlatform()) {
      Keyboard.hide()
    }
    await this.pdbminer.lookFor(this.searchQuery).then(response =>{
        console.log(response)
        if(!response?.result_set?.length){
          this.loading = false
          this.presentNoProtein()
          return
        }
        this.openFile.close()
        this.results = response
        this.totalPdbs = this.results.result_set.length
        this.currentPdb = 1
        this.structureId = this.results.result_set[0].identifier
        this._checkIfCurrentIsFavorite()
        this.pdbFocusService.setFocus(this.structureId)
        this.requestPDB()
      }
      ,err =>{
        console.log(err)
        this.loading = false
        if(err.status === 400){
          this.presentNoProtein()
        }
        else if(err.status === 0){
          this.presentNoInternet()
        }
        else{
          this.presentSearchUnavailable()
        }
      });
      this._popSearch()
    }
    

  _popSearch(){
    console.log("popping")
    this.popSearch =false
    setTimeout(() => {this.popSearch = true}, 500);
  }
  
  _checkIfCurrentIsFavorite(){
    console.log( )
    if(this.favoriteService.isFavorite({
      id: this.structureId,
      title: this.structureTitle,
      desc: this.structureDesc})){
      this.favorite = true
    }
    else{
      this.favorite = false
    }
  }

  cleanPDBInfo(info:string){
   const infoArray = info.split(' ')
   infoArray.shift()
   let i
   let finalInfo =""
   for(i =0;i<infoArray.length;i++){
     if(infoArray[i] != ''){
        finalInfo += infoArray[i] + ' '
     }
   }
   return finalInfo
  }

  _removeDateFromTitle(title:string){
    const titleArrray = title.split(' ')
    console.log(titleArrray)
    titleArrray.splice(2,1)
    titleArrray.splice(3,1)
    console.log(titleArrray)
    const newTitle =  titleArrray.join(" ")
    return newTitle
  }

  async requestPDB(){
    const id = this.structureId
    const sequence = ++this.loadSequence
    this.loading = true
    try{
      // favorites load from the copy on the device
      const text = await this.pdbStore.read(id) ?? await this.pdbStore.download(id)
      if(sequence !== this.loadSequence){
        return
      }
      const lines = text.split('\n')
      //need to write a custom rebuilder
      this.structureTitle = this._removeDateFromTitle(this.cleanPDBInfo(lines[0]))
      this.structureDesc = this.cleanPDBInfo(lines[1])
      //----
      this.structure = pv.io.pdb(text);
      this.preset();
      this.loadedId = id
      this.loadedText = text
      this.loading = false
      this.favoriteService.saveLocalCopy(id, text)
    }
    catch(error){
      if(sequence !== this.loadSequence){
        return
      }
      console.log(error)
      this.loading = false
      if(error instanceof PdbUnavailableError){
        this.presentNoProtein()
      }
      else{
        this.presentNoInternet()
      }
    }
  }

  nextPdb(){
    if(this.currentPdb < this.totalPdbs){
      this.currentPdb += 1
      this.structureId = this.results.result_set[this.currentPdb-1].identifier
      this._checkIfCurrentIsFavorite()
      this.pdbFocusService.setFocus(this.structureId)
      this.requestPDB()
    }
    this._checkIfCurrentIsFavorite()
  }
  prevPdb(){
    if(this.currentPdb > 1){
      this.currentPdb -= 1
      this.structureId = this.results.result_set[this.currentPdb-1].identifier
      this._checkIfCurrentIsFavorite()
      this.pdbFocusService.setFocus(this.structureId)
      this.requestPDB()
    }
    this._checkIfCurrentIsFavorite()
  }

  preset() {
    this.viewer.clear();
    const ligand = this.structure.select({rnames : ['RVP', 'SAH']});
    this.viewer.ballsAndSticks('ligand', ligand);
    this.viewer.cartoon('protein', this.structure);
    this.viewer.centerOn(this.structure);
    if(this.windowHeight > this.windownWidth){
      this._fitZoom()
    }
  }

  // the default zoom suits a wide screen; a tall one is narrower, so stand
  // further back by the same ratio
  private _fitZoom(){
    this.viewer.setZoom(DEFAULT_ZOOM * Math.max(1, this.windowHeight / this.windownWidth))
  }

  ballsAndSticks() {
    this.viewer.clear();
    try{
      this.viewer.ballsAndSticks('structure', this.structure);
    }
    catch{
      // nothing to draw until a structure has loaded
    }
  }
  cartoon() {
    this.viewer.clear();
    try{
      this.viewer.cartoon('structure', this.structure);
    }
    catch{
      // nothing to draw until a structure has loaded
    }
  }
  lines() {
    this.viewer.clear();
    try{
    this.viewer.lines('structure', this.structure);
    }
    catch{
      document.getElementById("noS").style.visibility = "visible"
    }
  }

  spheres() {
    this.viewer.clear();
    try{
    this.viewer.spheres('structure', this.structure);
    }
    catch{
      document.getElementById("noS").style.visibility = "visible"
    }
  }

  addFavorite(){
    this.favorite = true
    this.favoriteService.addFavorite({
      id: this.structureId,
      title: this.structureTitle,
      desc: this.structureDesc},
      this.loadedId === this.structureId ? this.loadedText : undefined)
  }

  removeFavorite(){
    this.favorite = false
    this.favoriteService.removeFavorite(({
      id: this.structureId,
      title: this.structureTitle,
      desc: this.structureDesc}))
  }

  async presentNoInternet () {
    const alert = await this.alertController.create({
      header: 'No Internet',
      message: 'Can not establish an internet connection.',
      buttons: ['OK']
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    console.log('onDidDismiss resolved with role', role);
  }

  async presentSearchUnavailable () {
    const alert = await this.alertController.create({
      header: 'Search Unavailable',
      message: 'RCSB is not responding. Please try again later.',
      buttons: ['OK']
    });
    await alert.present();
  }

  async presentNoProtein () {
    const alert = await this.alertController.create({
      header: 'Protein Not Found',
      message: 'Your protein cannot be found in the RCSB database.',
      buttons: ['OK']
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    console.log('onDidDismiss resolved with role', role);
  }

}