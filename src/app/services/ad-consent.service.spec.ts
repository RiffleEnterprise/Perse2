import { AdConsentService } from './ad-consent.service';

describe('AdConsentService', () => {
  function setup(consent: object, afterForm = consent) {
    const calls: string[] = [];
    const step = (name: string, result: unknown) => () => { calls.push(name); return Promise.resolve(result); };
    const service = new AdConsentService();
    service.admob = {
      requestConsentInfo: step('info', consent),
      showConsentForm: step('form', afterForm),
      showPrivacyOptionsForm: step('options', undefined),
      trackingAuthorizationStatus: step('status', { status: 'notDetermined' }),
      requestTrackingAuthorization: step('tracking', undefined),
      initialize: step('initialize', undefined),
    } as AdConsentService['admob'];
    return { service, calls };
  }

  it('asks for consent, then tracking, then starts ads', async () => {
    const { service, calls } = setup(
      { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false },
      { status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' });
    expect(await service.prepare()).toBe(true);
    expect(calls).toEqual(['info', 'form', 'status', 'tracking', 'initialize']);
    expect(service.privacyOptionsRequired).toBe(true);
  });

  it('does not track or start ads without consent', async () => {
    const { service, calls } = setup({ status: 'UNKNOWN', canRequestAds: false });
    expect(await service.prepare()).toBe(false);
    expect(calls).toEqual(['info']);
  });

  it('tries again after a failure', async () => {
    const { service, calls } = setup({ status: 'NOT_REQUIRED', canRequestAds: true });
    const working = service.admob.requestConsentInfo;
    service.admob.requestConsentInfo = () => new Promise((_, reject) => setTimeout(() => reject(new Error('offline'))));
    expect(await service.prepare()).toBe(false);
    service.admob.requestConsentInfo = working;
    expect(await service.prepare()).toBe(true);
    expect(calls).toContain('initialize');
  });
});
