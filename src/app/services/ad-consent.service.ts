import { Injectable } from '@angular/core';
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';

export const PRIVACY_POLICY_URL = 'https://dylanriffle.com/privacy/perse';

/**
 * Asks everything that has to be asked before any ad is requested, in order:
 * Google's consent form (only where the law requires one), then Apple's
 * tracking permission, and only then starts the ads SDK.
 */
@Injectable({ providedIn: 'root' })
export class AdConsentService {
  /** true when the user must be able to reopen the consent form */
  privacyOptionsRequired = false;
  /** replaced in tests */
  admob: Pick<typeof AdMob, 'requestConsentInfo' | 'showConsentForm' | 'showPrivacyOptionsForm' |
    'trackingAuthorizationStatus' | 'requestTrackingAuthorization' | 'initialize'> = AdMob;
  private ready: Promise<boolean>;

  /** Resolves true when ads may be shown. A failed attempt is retried on the next call. */
  prepare(): Promise<boolean> {
    this.ready ??= this.attempt();
    return this.ready;
  }

  private async attempt() {
    let allowed = false;
    try {
      allowed = await this.ask();
    } catch (err) {
      console.log(err);
    }
    if (!allowed) {
      this.ready = undefined;
    }
    return allowed;
  }

  showPrivacyOptions() {
    return this.admob.showPrivacyOptionsForm().catch(err => console.log(err));
  }

  private async ask() {
    let consent = await this.admob.requestConsentInfo();
    if (consent.status === AdmobConsentStatus.REQUIRED && consent.isConsentFormAvailable) {
      consent = await this.admob.showConsentForm();
    }
    this.privacyOptionsRequired =
      String(consent.privacyOptionsRequirementStatus) === 'REQUIRED';
    if (!consent.canRequestAds) {
      return false;
    }
    const tracking = await this.admob.trackingAuthorizationStatus();
    if (tracking.status === 'notDetermined') {
      await this.admob.requestTrackingAuthorization();
    }
    await this.admob.initialize();
    return true;
  }
}
