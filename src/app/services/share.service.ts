import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Directory } from '@capacitor/filesystem';

import { FILESYSTEM, SHARE } from './native';

export interface ShareRequest {
  canvas: HTMLCanvasElement;
  title: string;
  /** RCSB id, absent for a local file. */
  id?: string;
  fileName: string;
}

const MAX_WIDTH = 2048;

/** Shares a picture of the 3D view through the system share sheet. */
@Injectable({
  providedIn: 'root'
})
export class ShareService {
  private filesystem = inject(FILESYSTEM);
  private sharePlugin = inject(SHARE);

  async share({ canvas, title, id, fileName }: ShareRequest): Promise<void> {
    const image = this.snapshot(canvas);
    const url = id ? `https://www.rcsb.org/structure/${encodeURIComponent(id.toUpperCase())}` : undefined;
    let files: string[] | undefined;
    if (Capacitor.isNativePlatform()) {
      const { uri } = await this.filesystem.writeFile({
        path: `share/${fileName.replace(/[^A-Za-z0-9_-]/g, '_') || 'structure'}.png`,
        data: image.substring(image.indexOf(',') + 1),
        directory: Directory.Cache,
        recursive: true
      });
      files = [uri];
    }
    try {
      await this.sharePlugin.share({ title, text: title, url, files });
    }
    catch (error) {
      if (!/cancel|abort/i.test(String((error as Error)?.message))) {
        throw error;
      }
    }
  }

  /**
   * PNG data URL of the view on a white background. The viewer creates its WebGL context with
   * preserveDrawingBuffer; without it the canvas would read back empty, which throws here.
   */
  snapshot(canvas: HTMLCanvasElement): string {
    const scale = Math.min(1, MAX_WIDTH / canvas.width);
    const copy = document.createElement('canvas');
    copy.width = Math.round(canvas.width * scale);
    copy.height = Math.round(canvas.height * scale);
    const context = copy.getContext('2d');
    context.fillStyle = 'white';
    context.fillRect(0, 0, copy.width, copy.height);
    context.drawImage(canvas, 0, 0, copy.width, copy.height);
    const { data } = context.getImageData(0, 0, copy.width, copy.height);
    if (!data.some(channel => channel < 250)) {
      throw new Error('the 3D view is blank');
    }
    return copy.toDataURL('image/png');
  }
}
