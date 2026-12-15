import { onShoptet } from '../core/shoptet';

// Volba varianty ve dvou krocích. Produkty s více parametry (Gramáž x Příchuť) mají v Shoptetu všechny kombinace
// v jednom nativním selectu (`#simple-variants-select`, texty „Gramáž: 1 000 g, Příchuť: čokoláda - Skladem (799 Kč)“).
// Nad ním se postaví skupina přepínačů pro každý parametr (nativní radio, takže šipky, mezerník a čtečky fungují samy).
// Výběr nastaví nativní select a vyvolá `change`, Shoptet pak přepočítá cenu, dostupnost a tlačítko Do košíku.
// Select zůstává zdrojem pravdy a bez JS funguje beze změny; skrývá ho CSS až po nasazení komponenty (`data-me-variants`).
// Produkty s jedním parametrem nebo bez variant se nemění. Styly: src/styles/pages/_detail.scss.

const BLOCK = 'me-variants';
const SELECT_SELECTOR = '#simple-variants-select';

export interface VariantOption {
	/** Hodnota `option` (priceId). */
	value: string;
	/** Hodnoty parametrů v pořadí, např. ['1 000 g', 'čokoláda']. */
	values: string[];
	disabled: boolean;
}

export interface VariantModel {
	/** Názvy parametrů, např. ['Gramáž', 'Příchuť']. */
	names: string[];
	options: VariantOption[];
}

/** Text option bez dostupnosti a ceny: „Gramáž: 1 000 g, Příchuť: čokoláda - Skladem (799 Kč)“ na „Gramáž: 1 000 g, Příchuť: čokoláda“. */
function stripTail(text: string): string {
	return text
		.replace(/\u00a0/g, ' ')
		.replace(/\s+/g, ' ')
		.replace(/\s*\([^()]*\)\s*$/, '')
		.replace(/\s+-\s+[^-]*$/, '')
		.trim();
}

/** Rozdělí „Gramáž: 1 000 g, Příchuť: čokoláda“ na dvojice název a hodnota; neúspěch vrací null. */
export function parseOptionLabel(text: string): Array<[string, string]> | null {
	const parts = stripTail(text).split(/,\s+(?=[^:,]+:\s)/);
	const pairs: Array<[string, string]> = [];
	for (const part of parts) {
		const index = part.indexOf(':');
		if (index < 1) return null;
		const name = part.slice(0, index).trim();
		const value = part.slice(index + 1).trim();
		if (!name || !value) return null;
		pairs.push([name, value]);
	}
	return pairs;
}

/** Model z nativního selectu; null, když má méně než dva parametry nebo se text nedá rozparsovat. */
export function parseVariants(select: HTMLSelectElement): VariantModel | null {
	let names: string[] | null = null;
	const options: VariantOption[] = [];
	for (const option of Array.from(select.options)) {
		if (option.value === '') continue;
		const pairs = parseOptionLabel(option.textContent ?? '');
		if (!pairs) return null;
		const optionNames = pairs.map(([name]) => name);
		if (names === null) names = optionNames;
		else if (names.length !== optionNames.length || names.some((name, i) => name !== optionNames[i])) return null;
		options.push({ value: option.value, values: pairs.map(([, value]) => value), disabled: option.disabled });
	}
	if (!names || names.length < 2 || options.length === 0) return null;
	return { names, options };
}

/** Hodnoty parametru v pořadí prvního výskytu. */
export function valuesOf(model: VariantModel, index: number): string[] {
	return Array.from(new Set(model.options.map((option) => option.values[index] ?? '')));
}

/** Volba, která odpovídá vybraným hodnotám (`null` = parametr zatím nevybrán); undefined, když kombinace neexistuje. */
export function findOption(model: VariantModel, selected: ReadonlyArray<string | null>): VariantOption | undefined {
	if (selected.some((value) => value === null)) return undefined;
	return model.options.find((option) => !option.disabled && option.values.every((value, i) => value === selected[i]));
}

/** Je hodnota parametru k dispozici při aktuálním výběru ostatních parametrů? */
export function isValueAvailable(model: VariantModel, index: number, value: string, selected: ReadonlyArray<string | null>): boolean {
	return model.options.some((option) => !option.disabled && option.values[index] === value && option.values.every((v, i) => i === index || selected[i] === null || selected[i] === v));
}

let uid = 0;

function buildGroup(model: VariantModel, index: number, group: number): HTMLElement {
	const field = document.createElement('div');
	field.className = `${BLOCK}__group`;
	field.setAttribute('role', 'radiogroup');
	const legendId = `${BLOCK}-${group}-${index}`;
	field.setAttribute('aria-labelledby', legendId);
	const legend = document.createElement('span');
	legend.className = `${BLOCK}__label`;
	legend.id = legendId;
	legend.textContent = model.names[index] ?? '';
	const list = document.createElement('div');
	list.className = `${BLOCK}__options`;
	for (const value of valuesOf(model, index)) {
		const label = document.createElement('label');
		label.className = `${BLOCK}__option`;
		const input = document.createElement('input');
		input.type = 'radio';
		input.className = `${BLOCK}__input`;
		input.name = `${BLOCK}-${group}-${index}`;
		input.value = value;
		input.dataset.meVariantIndex = String(index);
		// Mimo formulář Shoptetu: do košíku se posílá jen nativní select (priceId)
		input.setAttribute('form', `${BLOCK}-none`);
		const text = document.createElement('span');
		text.className = `${BLOCK}__text`;
		text.textContent = value;
		label.append(input, text);
		list.append(label);
	}
	field.append(legend, list);
	return field;
}

export interface VariantPickerHandle {
	readonly root: HTMLElement;
	destroy(): void;
}

export function initVariantPicker(root: Document = document): VariantPickerHandle | null {
	const select = root.querySelector<HTMLSelectElement>(SELECT_SELECTOR);
	const host = select?.closest<HTMLElement>('#simple-variants') ?? select?.parentElement;
	if (!select || !host || host.querySelector(`.${BLOCK}`)) return null;
	const model = parseVariants(select);
	if (!model) return null;

	const group = (uid += 1);
	const picker = document.createElement('div');
	picker.className = BLOCK;
	const inputs: HTMLInputElement[][] = model.names.map(() => []);
	model.names.forEach((_, index) => {
		const field = buildGroup(model, index, group);
		picker.append(field);
		inputs[index] = Array.from(field.querySelectorAll<HTMLInputElement>('input'));
	});
	host.prepend(picker);
	host.dataset.meVariants = '';

	const selected = (): Array<string | null> => inputs.map((list) => list.find((input) => input.checked)?.value ?? null);

	// Nedostupné hodnoty (žádná povolená kombinace při aktuálním výběru ostatních parametrů) se vypnou
	const refresh = (): void => {
		const current = selected();
		inputs.forEach((list, index) => {
			for (const input of list) {
				const available = isValueAvailable(model, index, input.value, current);
				input.disabled = !available && !input.checked;
				input.closest('label')?.toggleAttribute('data-me-unavailable', input.disabled);
			}
		});
	};

	// Select určuje výběr: přepínače se nastaví podle aktuální volby
	const fromSelect = (): void => {
		const option = model.options.find((item) => item.value === select.value);
		inputs.forEach((list, index) => {
			for (const input of list) input.checked = option ? option.values[index] === input.value : false;
		});
		refresh();
	};

	const toSelect = (): void => {
		const option = findOption(model, selected());
		if (option) {
			if (select.value === option.value) return;
			select.value = option.value;
		} else if (select.value !== '') {
			select.value = '';
		} else {
			return;
		}
		select.dispatchEvent(new Event('change', { bubbles: true }));
	};

	const onChange = (event: Event): void => {
		const target = event.target as HTMLInputElement;
		if (!(target instanceof HTMLInputElement) || target.type !== 'radio') return;
		// Změna jednoho parametru, ostatní zůstanou; když kombinace neexistuje, ostatní se zruší
		const current = selected();
		if (!findOption(model, current) && current.every((value) => value !== null)) {
			inputs.forEach((list, index) => {
				if (index !== Number(target.dataset.meVariantIndex)) for (const input of list) input.checked = false;
			});
		}
		refresh();
		toSelect();
	};
	picker.addEventListener('change', onChange);
	select.addEventListener('change', fromSelect);
	const cleanups: Array<() => void> = [() => picker.removeEventListener('change', onChange), () => select.removeEventListener('change', fromSelect)];
	cleanups.push(onShoptet('ShoptetDOMContentChanged', fromSelect));

	// Předvolba: první dostupná kombinace, jen když není vybráno nic (např. z adresy s ?variant=)
	if (select.value === '') {
		const first = model.options.find((option) => !option.disabled);
		if (first) {
			inputs.forEach((list, index) => {
				const target = list.find((input) => input.value === first.values[index]);
				if (target) target.checked = true;
			});
			refresh();
			toSelect();
		}
	} else {
		fromSelect();
	}

	return {
		root: picker,
		destroy() {
			for (const cleanup of cleanups.splice(0)) cleanup();
			picker.remove();
			delete host.dataset.meVariants;
		},
	};
}
