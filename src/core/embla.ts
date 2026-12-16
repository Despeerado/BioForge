import type { EmblaPluginType } from 'embla-carousel';
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';

/**
 * Pluginy společné všem karuselům: posun dvěma prsty na touchpadu (vodorovné kolečko). Plugin reaguje jen na
 * gesto v ose karuselu, svislé kolečko necháme prohlížeči, takže stránka dál roluje.
 */
export function carouselPlugins(): EmblaPluginType[] {
	return [WheelGesturesPlugin()];
}
