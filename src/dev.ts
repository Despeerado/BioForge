// Dev entry injected by the proxy: loads the same code as production, styles get HMR
import './styles/main.scss';
import './main';

// Proxy skryje stránku (#me-dev-cloak), dokud Vite nevloží styly. Dva snímky po načtení modulů jsou styly
// v dokumentu i vykreslené, pak se zákryt sundá (jen jednou, HMR stylů ho už nepotřebuje).
requestAnimationFrame(() => {
	requestAnimationFrame(() => document.getElementById('me-dev-cloak')?.remove());
});
