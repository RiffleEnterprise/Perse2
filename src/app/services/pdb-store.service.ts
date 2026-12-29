import { Injectable, inject } from '@angular/core';
import { Directory, Encoding } from '@capacitor/filesystem';
import { isPdbText } from './pdb-file';

import { FILESYSTEM } from './native';

/** RCSB answered, but has no .pdb file for this entry. */
export class PdbUnavailableError extends Error {}

// Copies can always be downloaded again, so they stay out of iCloud backups.
const directory = Directory.LibraryNoCloud;

/** Downloads structures and keeps copies of them on the device. */
@Injectable({
  providedIn: 'root'
})
export class PdbStoreService {
  private filesystem = inject(FILESYSTEM);

  async download(id: string): Promise<string> {
    const response = await fetch(`https://files.rcsb.org/view/${encodeURIComponent(id)}.pdb`);
    if (response.status === 404) {
      throw new PdbUnavailableError(id);
    }
    const text = response.ok ? await response.text() : '';
    // also rejects the login page of a captive portal
    if (!isPdbText(text)) {
      throw new Error(`could not download ${id}`);
    }
    return text;
  }

  /** The saved copy, or null if there is no usable one. */
  async read(id: string): Promise<string | null> {
    try {
      const { data } = await this.filesystem.readFile({ path: this.path(id), directory, encoding: Encoding.UTF8 });
      return typeof data === 'string' && isPdbText(data) ? data : null;
    }
    catch {
      return null;
    }
  }

  async save(id: string, text: string): Promise<void> {
    await this.filesystem.writeFile({ path: this.path(id), data: text, directory, encoding: Encoding.UTF8, recursive: true });
  }

  async remove(id: string): Promise<void> {
    try {
      await this.filesystem.deleteFile({ path: this.path(id), directory });
    }
    catch {
      // there was no copy
    }
  }

  private path(id: string): string {
    return `favorites/${id.toUpperCase().replace(/[^A-Z0-9_]/g, '')}.pdb`;
  }
}
