import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';

/**
 * Logo « Lune-Z » : un croissant de lune et un z, en SVG.
 * Le croissant est un chemin (pas de masque), donc plusieurs logos
 * peuvent cohabiter sur la page sans conflit d'identifiants.
 */
@Component({
  selector: 'app-logo',
  standalone: true,
  imports: [NgIf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      class="logo-mark"
      [attr.width]="size"
      [attr.height]="size"
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false">
      <path d="M26.48 9.25A25 25 0 1 0 54.75 37.52A20 20 0 0 1 26.48 9.25Z" [attr.fill]="color" />
      <path
        *ngIf="withZ"
        d="M37 15h12L37 29h12"
        fill="none"
        [attr.stroke]="color"
        [attr.stroke-width]="strokeWidth"
        stroke-linecap="round"
        stroke-linejoin="round" />
    </svg>
    <span class="logo-word" *ngIf="wordmark">sommeil <span class="logo-word__light">profond</span></span>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; gap: 10px; line-height: 1; }
    .logo-mark { flex: 0 0 auto; display: block; }
    .logo-word { font-family: var(--font-ui); font-weight: 700; letter-spacing: -0.02em; font-size: 1.2em; white-space: nowrap; }
    .logo-word__light { font-weight: 300; }
  `]
})
export class LogoComponent {
  @Input() size = 34;
  @Input() color = '#F3C969';
  @Input() wordmark = false;
  @Input() withZ = true;

  /** Le trait du z s'épaissit quand le logo rapetisse, pour rester lisible. */
  get strokeWidth(): number {
    if (this.size <= 20) { return 7; }
    if (this.size <= 36) { return 4.5; }
    return 3.6;
  }
}
