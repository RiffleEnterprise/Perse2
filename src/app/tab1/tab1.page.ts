import { Component, OnInit, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { Platform } from '@ionic/angular/lazy';
import {PdbminerService} from '../services/pdbminer.service'
import {RcsbSearchResponse} from '../services/rcsb'
import {FavoriteService} from '../services/favorite.service'
import {PdbfocusService} from '../services/pdbfocus.service'
import { AlertController } from '@ionic/angular/lazy';
import { Capacitor } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import pv, { Structure, Viewer } from 'bio-pv/bio-pv.min';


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
export class Tab1Page implements OnInit {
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
  constructor(
    private favoriteService:FavoriteService, 
    private pdbminer:PdbminerService,
    private platform:Platform,
    private pdbFocusService:PdbfocusService,
    private alertController: AlertController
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
  }

  async ionViewWillEnter(){
    this.structureId = await this.pdbFocusService.getFocus()
    await this.requestPDB()
    await this.favoriteService.ready
    this._checkIfCurrentIsFavorite()
  }

  ionViewDidEnter(){
    this._checkIfCurrentIsFavorite()
  }

  async search(event,first){
    this.loading = true
    if (Capacitor.isNativePlatform()) {
      Keyboard.hide()
    }
    await this.pdbminer.lookFor(this.searchQuery).then(response =>{
        console.log(response)
        if(response == null){
          if(first){
            setTimeout(() => {this.search(event,false)}, 3000);
          }
          else{
            this.loading = false
            this.presentNoProtein()
          }
        }
        this.results = response
        this.totalPdbs = this.results.result_set.length
        this.currentPdb = 1
        this.structureId = this.results.result_set[0].identifier
        this._checkIfCurrentIsFavorite()
        this.pdbFocusService.setFocus(this.structureId)
        this.requestPDB()
        this.preset()
        this.loading = false
      }
      ,err =>{
        console.log(err)
        if(err.status == 400){
          this.presentNoProtein()
        }
        else{
          this.presentNoInternet()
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
    this.loading = true 
    const xhr = new XMLHttpRequest();
    console.log('https://files.rcsb.org/view/'+  this.structureId +'.pdb')

    xhr.open('GET', 'https://files.rcsb.org/view/'+  this.structureId +'.pdb');

    xhr.onreadystatechange = await (() => {
      if (xhr.readyState == 4) {
        try{
          const splitResponse = xhr.responseText.split('\n')
          //need to write a custom rebuilder
          this.structureTitle = this._removeDateFromTitle(this.cleanPDBInfo(splitResponse[0]))
          this.structureDesc = this.cleanPDBInfo(splitResponse[1])
          //----
          this.structure = pv.io.pdb(xhr.responseText);
          this.preset();
          this.loading = false
        }
        catch{
          this.loading = false
          console.log("broken")
          this.presentNoInternet()
        }
      }
    })
    xhr.send()
    }

  nextPdb(){
    if(this.currentPdb < this.totalPdbs){
      this.currentPdb += 1
      this.structureId = this.results.result_set[this.currentPdb-1].identifier
      this._checkIfCurrentIsFavorite()
      this.pdbFocusService.setFocus(this.structureId)
      this.requestPDB()
      this.preset()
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
      this.preset()
    }
    this._checkIfCurrentIsFavorite()
  }

  preset() {
    this.viewer.clear();
    const ligand = this.structure.select({rnames : ['RVP', 'SAH']});
    this.viewer.ballsAndSticks('ligand', ligand);
    this.viewer.cartoon('protein', this.structure);
    this.viewer.centerOn(this.structure);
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
      desc: this.structureDesc})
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

  async presentNoProtein () {
    const alert = await this.alertController.create({
      header: 'Protein Not Found',
      message: 'Your protein can no be found in the RCSB database.',
      buttons: ['OK']
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    console.log('onDidDismiss resolved with role', role);
  }

}