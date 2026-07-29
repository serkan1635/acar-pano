var playlist = require('../src/playlist');

describe('normalizeItems', function () {
    test('fiyat ekrani ogelerini varsayilan sure ile normalize eder', function () {
        expect(playlist.normalizeItems([{ type: 'doviz' }])).toEqual([
            { type: 'doviz', url: '', duration: 30 }
        ]);
    });

    test('sure alt siniri 5 saniyedir', function () {
        expect(playlist.normalizeItems([{ type: 'altin', duration: 1 }])[0].duration).toBe(5);
    });

    test('medya ogelerinde adres zorunludur', function () {
        expect(playlist.normalizeItems([{ type: 'image' }])).toBeNull();
        expect(playlist.normalizeItems([{ type: 'video', url: '' }])).toBeNull();
        expect(playlist.normalizeItems([{ type: 'url', url: 'https://x.test' }])).toEqual([
            { type: 'url', url: 'https://x.test', duration: 30 }
        ]);
    });

    test('bilinmeyen tur reddedilir', function () {
        expect(playlist.normalizeItems([{ type: 'pdf', url: 'a.pdf' }])).toBeNull();
    });

    test('dizi olmayan girdi reddedilir', function () {
        expect(playlist.normalizeItems(null)).toBeNull();
        expect(playlist.normalizeItems({ type: 'doviz' })).toBeNull();
    });
});

describe('resolveItems', function () {
    test('liste doluysa listeyi kullanir', function () {
        var items = [{ type: 'image', url: 'media/a.png', duration: 10 }];
        expect(playlist.resolveItems({ items: items }, 'doviz')).toBe(items);
    });

    test('liste yoksa ekran tipine duser', function () {
        expect(playlist.resolveItems(null, 'altin')).toEqual([
            { type: 'altin', url: '', duration: 30 }
        ]);
    });

    test('sirayla modunda iki fiyat ekrani doner', function () {
        var resolved = playlist.resolveItems({ items: [] }, 'rotate');
        expect(resolved.map(function (item) { return item.type; })).toEqual(['doviz', 'altin']);
    });
});
