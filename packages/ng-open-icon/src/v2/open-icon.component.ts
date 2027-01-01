import { ChangeDetectionStrategy, Component, ElementRef, Input, type OnChanges, type SimpleChanges } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { toSvg, type IconData, type IconSettings } from 'open-icon/render';
import { switchSvg } from 'open-icon/switch';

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
	@Input() on?: boolean;

	protected svg: SafeHtml = '';

	constructor(
		private readonly sanitizer: DomSanitizer,
		private readonly host: ElementRef<HTMLElement>
	) {}

	ngOnChanges(changes: SimpleChanges): void {
		const settings: IconSettings = { size: this.size, width: this.width, label: this.label, motion: this.motion, motionOn: this.motionOn, on: this.on };
		// Only `on` changed: switch the icon that is there, so it can move. New markup would start over.
		if (changes['on'] && Object.keys(changes).length === 1 && !changes['on'].firstChange) {
			const svg = this.host.nativeElement.querySelector('svg');
			if (svg) return switchSvg(svg, this.icon, settings);
		}
		// Angular strips SVG from HTML. This markup is ours, and toSvg escapes the settings.
		this.svg = this.sanitizer.bypassSecurityTrustHtml(toSvg(this.icon, settings));
	}
}
