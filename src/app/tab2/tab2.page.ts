import { Component, ChangeDetectionStrategy, HostBinding, NgZone } from '@angular/core';
import {FavoriteService} from '../services/favorite.service'
import {PdbfocusService} from '../services/pdbfocus.service'
import {OpenFileService} from '../services/open-file.service'
import { Router } from '@angular/router';
import { AdConsentService, PRIVACY_POLICY_URL } from '../services/ad-consent.service';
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
  readonly privacyPolicyUrl = PRIVACY_POLICY_URL
  empty = true
  //for admob
  admobSetup = false
  private settingUp = false
  private visible = false
  private listening = false
  // the banner overlays the web view, so the page is pushed down by its height
  @HostBinding('style.paddingTop.px') bannerHeight = 0

  constructor(
    private favoriteService:FavoriteService,
    private pdbFocusService:PdbfocusService,
    private router:Router,
    private platform:Platform,
    private zone:NgZone,
    private openFile:OpenFileService,
    readonly consent:AdConsentService)
    {}

  async setupAdMob(){
    //ads are native only
    if(!Capacitor.isNativePlatform() || this.settingUp){
      return
    }
    this.settingUp = true
    try{
      await this.platform.ready()
      if(!await this.consent.prepare()){
        return
      }
      if(!this.listening){
        this.listening = true
        await AdMob.addListener(BannerAdPluginEvents.SizeChanged, size => {
          this.zone.run(() => this.bannerHeight = size.height)
        })
      }
      const adId = this.platform.is("ios")
        ? 'ca-app-pub-7436607995177518/9893580317'
        : 'ca-app-pub-7436607995177518/3835470248'
      await AdMob.showBanner({ adId, position: BannerAdPosition.TOP_CENTER })
      this.admobSetup=true
      //the user may have left the tab while we were waiting
      if(!this.visible){
        await AdMob.hideBanner()
      }
    }
    catch(err){
      console.log(err)
    }
    finally{
      this.settingUp = false
    }
  }

  ionViewWillEnter(){
    this.visible = true
    if(this.admobSetup){
      AdMob.resumeBanner()
    }
    else{
      this.setupAdMob()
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
    this.visible = false
    if(this.admobSetup){
      AdMob.hideBanner()
    }
    console.log("leaving")
  }

}
