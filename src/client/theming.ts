import { followLanguage } from './speaking.ts';
import { applyTheme, DARK } from './theme.ts';

applyTheme();
DARK.addEventListener('change', applyTheme);
addEventListener('storage', applyTheme);
addEventListener('pageshow', applyTheme);
followLanguage();
