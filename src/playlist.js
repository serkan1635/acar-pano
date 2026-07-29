/**
 * Oynatma listesi ogeleri icin dogrulama/normalizasyon.
 * PHP tarafindaki normalize_items() ile ayni kurallari uygular.
 */

var ITEM_TYPES = ['doviz', 'altin', 'image', 'video', 'url'];
var URL_REQUIRED_TYPES = ['image', 'video', 'url'];
var MIN_DURATION = 5;
var DEFAULT_DURATION = 30;

/**
 * @returns {Array|null} gecersiz oge varsa null
 */
function normalizeItems(items) {
    if (!Array.isArray(items)) { return null; }

    var normalized = [];
    for (var i = 0; i < items.length; i++) {
        var item = items[i] || {};
        if (ITEM_TYPES.indexOf(item.type) === -1) { return null; }
        var url = item.url || '';
        if (URL_REQUIRED_TYPES.indexOf(item.type) !== -1 && !url) { return null; }
        normalized.push({
            type: item.type,
            url: url,
            duration: Math.max(MIN_DURATION, parseInt(item.duration, 10) || DEFAULT_DURATION)
        });
    }
    return normalized;
}

/** Cihazin gosterecegi ilk ogeyi belirler (liste bos ise ekran tipine duser). */
function resolveItems(playlist, screen) {
    var items = playlist && Array.isArray(playlist.items) ? playlist.items : [];
    if (items.length) { return items; }
    if (screen === 'rotate') {
        return [
            { type: 'doviz', url: '', duration: DEFAULT_DURATION },
            { type: 'altin', url: '', duration: DEFAULT_DURATION }
        ];
    }
    return [{ type: screen === 'altin' ? 'altin' : 'doviz', url: '', duration: DEFAULT_DURATION }];
}

module.exports = { ITEM_TYPES: ITEM_TYPES, MIN_DURATION: MIN_DURATION, normalizeItems: normalizeItems, resolveItems: resolveItems };
