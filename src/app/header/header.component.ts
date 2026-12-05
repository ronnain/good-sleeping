import { Component, DestroyRef, HostListener, inject } from '@angular/core';
import { DOCUMENT, NgIf } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { LinkComponentComponent } from '../shared/component/link-component/link-component.component';
import { LogoComponent } from '../shared/component/logo/logo.component';

/**
 * En-tête du site.
 * Le passage desktop / mobile se fait uniquement en CSS : le rendu serveur
 * envoie donc un menu mobile fermé, sans dépendre de `window` ou `screen`.
 */
@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrls: ['./header.component.scss'],
    standalone: true,
    imports: [RouterLink, NgIf, LinkComponentComponent, LogoComponent]
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  /**
   * Fond nuit sur l'accueil (le hero continue l'en-tête), fond clair ailleurs.
   * Valeur initiale lue sur l'URL du document : au démarrage, `router.url` vaut
   * encore « / » et ferait clignoter l'en-tête sombre sur les autres pages.
   */
  isDark = this.isHome(this.document.location?.pathname ?? this.router.url);
  menuOpen = false;

  readonly testsQueryParams = { categorie: 'quizz' };

  constructor() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(inject(DestroyRef))
    ).subscribe(event => {
      this.isDark = this.isHome(event.urlAfterRedirects);
      this.menuOpen = false;
    });
  }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu() {
    this.menuOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closeMenu();
  }

  private isHome(url: string): boolean {
    const path = (url || '/').split(/[?#]/)[0];
    return path === '/' || path === '';
  }
}
