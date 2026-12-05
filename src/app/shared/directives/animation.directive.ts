import { AfterViewInit, Directive, ElementRef, Inject, Input, OnDestroy, PLATFORM_ID, Renderer2 } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Fait apparaître l'élément en douceur quand il entre dans l'écran.
 *
 * L'élément reste visible par défaut : il n'est masqué que dans le navigateur,
 * s'il est hors de l'écran au chargement, et si l'utilisateur n'a pas demandé
 * à réduire les animations. Un échec du JS ne peut donc plus le cacher.
 */
@Directive({
    selector: '[animateThat]',
    standalone: true
})
export class AnimateThatDirective implements AfterViewInit, OnDestroy {

    @Input()
    sideAnimation: "left" | "right" | "bottom" = "bottom";

    private readonly offsets = {
        left: 'translateX(-40px)',
        right: 'translateX(40px)',
        bottom: 'translateY(40px)'
    };

    private observer?: IntersectionObserver;

    constructor(
        private element: ElementRef<HTMLElement>,
        private renderer: Renderer2,
        @Inject(PLATFORM_ID) private platformId: Object
    ) { }

    ngAfterViewInit() {
        if (!isPlatformBrowser(this.platformId) || typeof IntersectionObserver === 'undefined') {
            return;
        }
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return;
        }

        const el = this.element.nativeElement;
        let firstCallback = true;

        this.observer = new IntersectionObserver(([entry]) => {
            if (firstCallback) {
                firstCallback = false;
                if (entry.isIntersecting) {
                    // Déjà à l'écran au chargement : on ne touche à rien.
                    this.disconnect();
                    return;
                }
                this.renderer.setStyle(el, 'opacity', '0');
                this.renderer.setStyle(el, 'transform', this.offsets[this.sideAnimation]);
                return;
            }
            if (entry.isIntersecting) {
                this.renderer.setStyle(el, 'transition', 'opacity 500ms ease-in-out, transform 500ms ease-in-out');
                this.renderer.setStyle(el, 'opacity', '1');
                this.renderer.setStyle(el, 'transform', 'none');
                this.disconnect();
            }
        }, { threshold: 0.15 });

        this.observer.observe(el);
    }

    ngOnDestroy() {
        this.disconnect();
    }

    private disconnect() {
        this.observer?.disconnect();
        this.observer = undefined;
    }
}
