import { ChangeDetectionStrategy, Component, Input, type OnChanges } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { toSvg, type IconData, type IconSettings } from 'open-icon/render';

/** `<open-icon [icon]="bell" [size]="24" [width]="6" label="Notifications" />` */
@Component({
	selector: 'open-icon',
	standalone: true,
	template: '',
	styles: ':host { display: inline-block; line-height: 0; }',
	host: { '[innerHTML]': 'svg' },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpenIcon implements OnChanges {
	@Input({ required: true }) icon!: IconData;
	@Input() size?: number | string;
	@Input() width?: number | string;
	@Input() label?: string;
	@Input() motion?: IconSettings['motion'];
	@Input() motionOn?: IconSettings['motionOn'];

	protected svg: SafeHtml = '';

	constructor(private readonly sanitizer: DomSanitizer) {}

	ngOnChanges(): void {
		// Angular strips SVG from HTML. This markup is ours, and toSvg escapes the settings.
		this.svg = this.sanitizer.bypassSecurityTrustHtml(
			toSvg(this.icon, { size: this.size, width: this.width, label: this.label, motion: this.motion, motionOn: this.motionOn })
		);
	}
}
