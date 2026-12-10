import { initNotFound } from '../components/not-found';
import { devLog } from '../core/log';

export function init(): void {
	devLog('page init: not-found');
	initNotFound();
}
