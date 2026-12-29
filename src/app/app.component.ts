import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { OpenFileService } from './services/open-file.service';

@Component({
    selector: 'app-root',
    templateUrl: 'app.component.html',
    styleUrls: ['app.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AppComponent {
  constructor(openFile: OpenFileService) {
    if (Capacitor.isNativePlatform()) {
      openFile.listen();
    }
  }
}
