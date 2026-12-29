import { Injectable, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular/lazy';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Encoding } from '@capacitor/filesystem';
import pv, { Structure } from 'bio-pv/bio-pv.min';
import { BehaviorSubject } from 'rxjs';
import { MAX_PDB_BYTES, hasBackbone, isPdbText, pdbTitle } from './pdb-file';

import { FILESYSTEM } from './native';

export interface LocalStructure {
  fileName: string;
  title: string;
  structure: Structure;
  hasBackbone: boolean;
}

/** Opens .pdb files handed to the app by Files, Mail or AirDrop. */
@Injectable({
  providedIn: 'root'
})
export class OpenFileService {
  /** The file on screen, or null when an RCSB structure is shown. */
  readonly current = new BehaviorSubject<LocalStructure | null>(null);
  private latest = 0;
  private filesystem = inject(FILESYSTEM);

  constructor(private alertController: AlertController, private router: Router, private zone: NgZone) {}

  /** The native side holds on to the URL that launched the app until this listens. */
  async listen(): Promise<void> {
    await App.addListener('appUrlOpen', ({ url }) => this.zone.run(() => this.open(url)));
  }

  async open(url: string): Promise<void> {
    if (!/^(file|content):/i.test(url)) {
      return;
    }
    const request = ++this.latest;
    const fileName = this.fileName(url);
    try {
      if (await this.size(url) > MAX_PDB_BYTES) {
        return await this.fail(`${fileName} is too large. The limit is 10 MB.`);
      }
      const { data } = await this.filesystem.readFile({ path: url, encoding: Encoding.UTF8 });
      const text = data as string;
      if (text.length > MAX_PDB_BYTES) {
        return await this.fail(`${fileName} is too large. The limit is 10 MB.`);
      }
      const structure = isPdbText(text) ? pv.io.pdb(text) : null;
      if (!structure) {
        return await this.fail(`${fileName} is not a readable PDB file.`);
      }
      if (request !== this.latest) {
        return;
      }
      this.current.next({ fileName, title: pdbTitle(text) || fileName, structure, hasBackbone: hasBackbone(text) });
      await this.router.navigate(['tabs/tab1']);
    }
    catch (error) {
      console.log(error);
      await this.fail(`${fileName} could not be opened.`);
    }
    finally {
      await this.removeInboxCopy(url);
    }
  }

  close(): void {
    if (this.current.value) {
      this.current.next(null);
    }
  }

  async fail(message: string): Promise<void> {
    const alert = await this.alertController.create({ header: 'Can\u2019t Open File', message, buttons: ['OK'] });
    await alert.present();
  }

  private fileName(url: string): string {
    const name = url.split('/').pop() || 'file';
    try {
      return decodeURIComponent(name);
    }
    catch {
      return name;
    }
  }

  private async size(url: string): Promise<number> {
    try {
      return (await this.filesystem.stat({ path: url })).size;
    }
    catch {
      // some Android providers cannot be asked; the length is checked after reading
      return 0;
    }
  }

  /** iOS copies each incoming file into Inbox and leaves it to the app to delete. */
  private async removeInboxCopy(url: string): Promise<void> {
    // Documents/Inbox, or tmp/<bundle id>-Inbox. Never delete a user's own file on Android.
    if (Capacitor.getPlatform() !== 'android' && /^file:.*\/(Documents\/|tmp\/[^/]*-)Inbox\//.test(url)) {
      await this.filesystem.deleteFile({ path: url }).catch(error => console.log(error));
    }
  }
}
