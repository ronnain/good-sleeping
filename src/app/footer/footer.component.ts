import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { LinkComponentComponent } from '../shared/component/link-component/link-component.component';
import { LogoComponent } from '../shared/component/logo/logo.component';

@Component({
    selector: 'app-footer',
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.scss'],
    standalone: true,
    imports: [LinkComponentComponent, LogoComponent]
})
export class FooterComponent {

  readonly currentYear = new Date().getFullYear();

  constructor(@Inject(PLATFORM_ID) private platformId: Object) { }

  scrollToTop() {
    if (isPlatformBrowser(this.platformId)) {
      window.scrollTo(0, 0);
    }
  }

}
