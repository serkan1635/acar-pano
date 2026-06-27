/**
 * @jest-environment jsdom
 */
var { svgKulce, svgPara, sarrafiyeListesi, buildGoldRowsHtml, updateGoldPrices } = require('../src/gold');

describe('gold SVG icons', function () {
  test('svgKulce contains an SVG element', function () {
    expect(svgKulce).toContain('<svg');
    expect(svgKulce).toContain('</svg>');
  });

  test('svgPara contains an SVG element', function () {
    expect(svgPara).toContain('<svg');
    expect(svgPara).toContain('</svg>');
  });

  test('svgKulce has gold-icon-svg class', function () {
    expect(svgKulce).toContain('class="gold-icon-svg"');
  });

  test('svgPara has gold-icon-svg class', function () {
    expect(svgPara).toContain('class="gold-icon-svg"');
  });

  test('svgKulce uses gold color #ffbd03', function () {
    expect(svgKulce).toContain('#ffbd03');
  });
});

describe('sarrafiyeListesi gold list', function () {
  test('contains 7 gold types', function () {
    expect(sarrafiyeListesi.length).toBe(7);
  });

  test('each entry has id, icon, and name', function () {
    sarrafiyeListesi.forEach(function (g) {
      expect(g).toHaveProperty('id');
      expect(g).toHaveProperty('icon');
      expect(g).toHaveProperty('name');
    });
  });

  test('ids are unique', function () {
    var ids = sarrafiyeListesi.map(function (g) { return g.id; });
    var unique = ids.filter(function (v, i, a) { return a.indexOf(v) === i; });
    expect(unique.length).toBe(ids.length);
  });

  test('contains expected gold types', function () {
    var ids = sarrafiyeListesi.map(function (g) { return g.id; });
    expect(ids).toContain('ons');
    expect(ids).toContain('gram');
    expect(ids).toContain('ceyrek');
    expect(ids).toContain('yarim');
    expect(ids).toContain('cumhuriyet');
    expect(ids).toContain('has');
    expect(ids).toContain('bilezik');
  });

  test('icons reference either svgKulce or svgPara', function () {
    sarrafiyeListesi.forEach(function (g) {
      expect(g.icon === svgKulce || g.icon === svgPara).toBe(true);
    });
  });

  test('coin-type items use svgPara icon', function () {
    var coinIds = ['ceyrek', 'yarim', 'cumhuriyet'];
    coinIds.forEach(function (id) {
      var item = sarrafiyeListesi.find(function (g) { return g.id === id; });
      expect(item.icon).toBe(svgPara);
    });
  });

  test('bar-type items use svgKulce icon', function () {
    var barIds = ['ons', 'gram', 'has', 'bilezik'];
    barIds.forEach(function (id) {
      var item = sarrafiyeListesi.find(function (g) { return g.id === id; });
      expect(item.icon).toBe(svgKulce);
    });
  });
});

describe('buildGoldRowsHtml', function () {
  test('returns empty string for empty list', function () {
    expect(buildGoldRowsHtml([])).toBe('');
  });

  test('generates correct number of price-row divs', function () {
    var html = buildGoldRowsHtml(sarrafiyeListesi);
    var matches = html.match(/class="price-row"/g);
    expect(matches.length).toBe(7);
  });

  test('generates gold-prefixed buy/sell element ids', function () {
    var subset = [{ id: 'ons', icon: svgKulce, name: 'ONS' }];
    var html = buildGoldRowsHtml(subset);
    expect(html).toContain('id="gold-b-ons"');
    expect(html).toContain('id="gold-s-ons"');
  });

  test('includes gold name in output', function () {
    var subset = [{ id: 'gram', icon: svgKulce, name: 'GRAM ALTIN' }];
    var html = buildGoldRowsHtml(subset);
    expect(html).toContain('GRAM ALTIN');
  });

  test('includes SVG icon in output', function () {
    var subset = [{ id: 'ceyrek', icon: svgPara, name: 'CEYREK' }];
    var html = buildGoldRowsHtml(subset);
    expect(html).toContain('<svg');
  });

  test('sets initial price to 0.000', function () {
    var subset = [{ id: 'has', icon: svgKulce, name: 'HAS' }];
    var html = buildGoldRowsHtml(subset);
    expect(html).toContain('>0.000</div>');
  });

  test('applies buy-color and sell-color classes', function () {
    var subset = [{ id: 'bilezik', icon: svgKulce, name: 'BILEZIK' }];
    var html = buildGoldRowsHtml(subset);
    expect(html).toContain('buy-color');
    expect(html).toContain('sell-color');
  });
});

describe('updateGoldPrices', function () {
  var container;

  beforeEach(function () {
    document.body.innerHTML = '';
    container = document.createElement('div');
    container.innerHTML = buildGoldRowsHtml(sarrafiyeListesi);
    document.body.appendChild(container);
  });

  test('updates buy and sell prices from data', function () {
    var data = { buy_gram: '6.118,07', sell_gram: '6.250,00' };
    var result = updateGoldPrices(data, sarrafiyeListesi, document);
    expect(result).toBe(true);
    expect(document.getElementById('gold-b-gram').innerText).toBe('6.118,07');
    expect(document.getElementById('gold-s-gram').innerText).toBe('6.250,00');
  });

  test('returns false for null data', function () {
    expect(updateGoldPrices(null, sarrafiyeListesi, document)).toBe(false);
  });

  test('does not crash with unrelated data keys', function () {
    var data = { buy_xyz: '1.000', sell_xyz: '2.000' };
    var result = updateGoldPrices(data, sarrafiyeListesi, document);
    expect(result).toBe(false);
  });

  test('updates multiple gold types at once', function () {
    var data = {
      buy_ons: '2.345,50', sell_ons: '2.346,20',
      buy_ceyrek: '10.003,05', sell_ceyrek: '10.250,00',
      buy_cumhuriyet: '39.889,84', sell_cumhuriyet: '40.900,00'
    };
    updateGoldPrices(data, sarrafiyeListesi, document);
    expect(document.getElementById('gold-b-ons').innerText).toBe('2.345,50');
    expect(document.getElementById('gold-s-ceyrek').innerText).toBe('10.250,00');
    expect(document.getElementById('gold-b-cumhuriyet').innerText).toBe('39.889,84');
  });

  test('only updates buy if sell is missing', function () {
    var data = { buy_has: '6.125,00' };
    updateGoldPrices(data, sarrafiyeListesi, document);
    expect(document.getElementById('gold-b-has').innerText).toBe('6.125,00');
    expect(document.getElementById('gold-s-has').textContent).toBe('0.000');
  });

  test('only updates sell if buy is missing', function () {
    var data = { sell_bilezik: '5.750,00' };
    updateGoldPrices(data, sarrafiyeListesi, document);
    expect(document.getElementById('gold-b-bilezik').textContent).toBe('0.000');
    expect(document.getElementById('gold-s-bilezik').innerText).toBe('5.750,00');
  });

  test('handles all gold items from sample data', function () {
    var data = {
      buy_ons: '2.345,50', sell_ons: '2.346,20',
      buy_gram: '6.118,07', sell_gram: '6.250,00',
      buy_ceyrek: '10.003,05', sell_ceyrek: '10.250,00',
      buy_yarim: '20.006,10', sell_yarim: '20.500,00',
      buy_cumhuriyet: '39.889,84', sell_cumhuriyet: '40.900,00',
      buy_has: '6.125,00', sell_has: '6.155,00',
      buy_bilezik: '5.650,00', sell_bilezik: '5.750,00'
    };
    var result = updateGoldPrices(data, sarrafiyeListesi, document);
    expect(result).toBe(true);
    sarrafiyeListesi.forEach(function (g) {
      expect(document.getElementById('gold-b-' + g.id).innerText).toBe(data['buy_' + g.id]);
      expect(document.getElementById('gold-s-' + g.id).innerText).toBe(data['sell_' + g.id]);
    });
  });
});
