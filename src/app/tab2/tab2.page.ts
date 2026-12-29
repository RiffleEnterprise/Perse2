import { Component, ChangeDetectionStrategy, HostBinding, NgZone } from '@angular/core';
import {FavoriteService} from '../services/favorite.service'
import {PdbfocusService} from '../services/pdbfocus.service'
import {OpenFileService} from '../services/open-file.service'
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { AdMob, BannerAdPluginEvents, BannerAdPosition } from '@capacitor-community/admob';
import { Platform } from '@ionic/angular/lazy';

@Component({
    selector: 'app-tab2',
    templateUrl: 'tab2.page.html',
    styleUrls: ['tab2.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Tab2Page {
  
  favorites
  empty = true
  //for admob
  admobSetup = false
  // the banner overlays the web view, so the page is pushed down by its height
  @HostBinding('style.paddingTop.px') bannerHeight = 0

  constructor(
    private favoriteService:FavoriteService,
    private pdbFocusService:PdbfocusService,
    private router:Router,
    private platform:Platform,
    private zone:NgZone,
    private openFile:OpenFileService)
    {
      this.platform.ready().then(() => this.setupAdMob());
    }

  async setupAdMob(){
    //ads are native only
    if(!Capacitor.isNativePlatform()){
      return
    }
    await AdMob.initialize();
    await AdMob.requestTrackingAuthorization()
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, size => {
      this.zone.run(() => this.bannerHeight = size.height)
    })
    const adId = this.platform.is("ios")
      ? 'ca-app-pub-7436607995177518/9893580317'
      : 'ca-app-pub-7436607995177518/3835470248'
    await AdMob.showBanner({ adId, position: BannerAdPosition.TOP_CENTER })
    this.admobSetup=true
  }

  ionViewWillEnter(){
    if(this.admobSetup){
      AdMob.resumeBanner()
    }
    this.favorites = this.favoriteService.getFavorites()
    this.empty = this.favorites.length == 0
  }
  removeFavorite(favorite){
    console.log(favorite)
    this.favoriteService.removeFavorite(favorite)
    this.favorites = this.favoriteService.getFavorites()
    this.empty = this.favorites.length == 0
  }
  load(favorite){
    this.openFile.close()
    this.pdbFocusService.setFocus(favorite.id)
    this.router.navigate(['tabs/tab1'])
  }

  ionViewWillLeave(){
    if(this.admobSetup){
      AdMob.hideBanner()
    }
    console.log("leaving")
  }

}
