import { InjectionToken } from '@angular/core';
import { Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

// Capacitor plugins are proxies that cannot be spied on, so services receive them through these.
export const FILESYSTEM = new InjectionToken('Filesystem', { providedIn: 'root', factory: () => Filesystem });
export const SHARE = new InjectionToken('Share', { providedIn: 'root', factory: () => Share });
