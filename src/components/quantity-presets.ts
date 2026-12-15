import { onShoptet } from '../core/shoptet';

// Rychlá volba množství „1 ks / 2 ks / 3 ks“ (segmentovaný přepínač) nad řádkem Množství a Do košíku na detailu.
// Výběr zapíše hodnotu do nativního pole množství (`.add-to-cart input.amount`) a vyvolá `input` a `change`,
// takže Shoptet ověří minimum, maximum i desetinná místa po svém. Jen volba množství, žádné slevy ani ceny.
// Pole zůstává zdrojem pravdy: ruční zadání a tlačítka plus a minus přepínač synchronizují, jiná hodnota než
// 1 až 3 nezvýrazní nic. Hodnoty mimo minimum a maximum (např. po volbě varianty) jsou vypnuté.
// Použije se jen u celých kusů (data-decimals 0). Bez JS zůstává nativní pole. Styly: src/styles/pages/_detail.scss.

const BLOCK = 'me-qty';
const AMOUNT_SELECTOR = '.p-detail .add-to-cart input.amount';
export const PRESETS: readonly number[] = [1, 2, 3];

let uid = 0;

function limits(input: HTMLInputElement): { min: number; max: number } {
	const min = Number.parseFloat(input.min);
	const max = Number.parseFloat(input.max);
	return { min: Number.isFinite(min) ? min : 1, max: Number.isFinite(max) ? max : Number.POSITIVE_INFINITY };
}

export interface QuantityPresetsHandle {
	readonly root: HTMLElement;
	destroy(): void;
}

export function initQuantityPresets(root: Document = document): QuantityPresetsHandle | null {
	const amount = root.querySelector<HTMLInputElement>(AMOUNT_SELECTOR);
	const row = amount?.closest<HTMLElement>('.add-to-cart');
	if (!amount || !row || row.parentElement?.querySelector(`.${BLOCK}`)) return null;
	if (amount.dataset.decimals !== undefined && Number(amount.dataset.decimals) !== 0) return null;
	if (Number.parseFloat(amount.step || '1') !== 1) return null;

	const group = (uid += 1);
	const wrapper = document.createElement('div');
	wrapper.className = BLOCK;
	wrapper.setAttribute('role', 'radiogroup');
	const labelId = `${BLOCK}-${group}-label`;
	wrapper.setAttribute('aria-labelledby', labelId);
	const label = document.createElement('span');
	label.className = `${BLOCK}__label`;
	label.id = labelId;
	label.textContent = 'Počet kusů';
	const list = document.createElement('div');
	list.className = `${BLOCK}__options`;

	const inputs = PRESETS.map((count) => {
		const item = document.createElement('label');
		item.className = `${BLOCK}__option`;
		const radio = document.createElement('input');
		radio.type = 'radio';
		radio.className = `${BLOCK}__input`;
		radio.name = `${BLOCK}-${group}`;
		radio.value = String(count);
		// Mimo formulář Shoptetu: do košíku se posílá jen nativní pole množství
		radio.setAttribute('form', `${BLOCK}-none`);
		const text = document.createElement('span');
		text.className = `${BLOCK}__text`;
		text.textContent = `${count} ks`;
		item.append(radio, text);
		list.append(item);
		return radio;
	});
	wrapper.append(label, list);
	row.before(wrapper);

	const sync = (): void => {
		const { min, max } = limits(amount);
		const value = Number.parseFloat(amount.value);
		for (const radio of inputs) {
			const count = Number(radio.value);
			radio.checked = value === count;
			radio.disabled = count < min || count > max;
			radio.closest('label')?.toggleAttribute('data-me-unavailable', radio.disabled);
		}
	};

	const onChange = (event: Event): void => {
		const target = event.target as HTMLInputElement;
		if (!(target instanceof HTMLInputElement) || !target.checked) return;
		amount.value = target.value;
		amount.dispatchEvent(new Event('input', { bubbles: true }));
		amount.dispatchEvent(new Event('change', { bubbles: true }));
		sync();
	};
	wrapper.addEventListener('change', onChange);
	// Nativní pole mění uživatel i Shoptet (plus a minus, po volbě varianty se přepíše min a max)
	amount.addEventListener('input', sync);
	amount.addEventListener('change', sync);
	const stepButtons = Array.from(row.querySelectorAll<HTMLElement>('.increase, .decrease'));
	// Shoptet mění množství v obsluze kliknutí, proto se přepočet odloží za ni
	const afterClick = (): void => {
		window.setTimeout(sync, 0);
	};
	for (const button of stepButtons) button.addEventListener('click', afterClick);
	const cleanups: Array<() => void> = [
		() => wrapper.removeEventListener('change', onChange),
		() => amount.removeEventListener('input', sync),
		() => amount.removeEventListener('change', sync),
		...stepButtons.map((button) => () => button.removeEventListener('click', afterClick)),
		onShoptet('ShoptetVariantAvailable', sync),
		onShoptet('ShoptetVariantUnavailable', sync),
	];
	sync();

	return {
		root: wrapper,
		destroy() {
			for (const cleanup of cleanups.splice(0)) cleanup();
			wrapper.remove();
		},
	};
}
