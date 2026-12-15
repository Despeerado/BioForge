import { initArticle } from '../components/article';
import { devLog } from '../core/log';

export function init(): void {
	devLog('page init: post');
	initArticle();
}
