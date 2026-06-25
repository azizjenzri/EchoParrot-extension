export const normalizeWhitespace = (value: string) =>
  (value || '')
    .replace(/[\n\r\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

const countLetters = (value: string) => {
  const m = (value || '').match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g);
  return m ? m.length : 0;
};

const looksLikeGarbageName = (value: string) => {
  const v = normalizeWhitespace(value);
  const lower = v.toLowerCase();

  if (!v) return true;

  // Known bad pattern seen in CRM tables (icon placeholders, template strings)
  if (lower.includes('favicon_url')) return true;
  if (lower.includes('favicon') && lower.includes('title/*')) return true;
  if (/favicon[_-]?url\s*\/\*\s*\/\s*title\s*\/\*\s*\/\s*\d+/i.test(v)) return true;

  // Obvious URL/path-like identifiers (lots of separators, almost no letters)
  const letters = countLetters(v);
  const separators = (v.match(/[\/_*]+/g) || []).join('').length;
  if (separators >= 6 && letters <= 6) return true;
  if (v.includes('/*') || v.includes('*/')) return true;

  // Material icons / UI tokens sometimes captured as text
  if (['drag_indicator', 'more_vert', 'chevron_right', 'chevron_left'].some(t => lower.includes(t))) return true;

  return false;
};

export const sanitizeContactName = (rawName: string | undefined | null, phone?: string) => {
  let name = normalizeWhitespace(String(rawName || ''));
  if (!name) return '';

  // Drop names that are actually phones
  if (/^\+?[\d\s\-()]+$/.test(name)) return '';
  if (phone) {
    const onlyDigitsName = name.replace(/[^\d+]/g, '');
    const onlyDigitsPhone = String(phone).replace(/[^\d+]/g, '');
    if (onlyDigitsName && onlyDigitsPhone && onlyDigitsName === onlyDigitsPhone) return '';
  }

  if (looksLikeGarbageName(name)) return '';

  // Karlia/Sellsy UI words that sometimes get captured instead of a real contact name
  const lower = name.toLowerCase();
  const uiWords = [
    'répertoires', 'repertoires', 'nouveau', 'client', 'clients', 'contacts', 'prospects',
    'champs', 'personnalis', 'recherche', 'doublons', 'corbeille', 'exporter', 'importer',
    'modifier', 'supprimer', 'actions', 'filtre', 'filtres'
  ];
  const hitCount = uiWords.reduce((acc, w) => acc + (lower.includes(w) ? 1 : 0), 0);
  if (hitCount >= 3) return '';

  // Clamp length for readability
  const words = name.split(' ').filter(Boolean);
  if (words.length > 8) name = words.slice(0, 8).join(' ');
  if (name.length > 48) name = name.slice(0, 48).trimEnd() + '…';
  return name;
};
