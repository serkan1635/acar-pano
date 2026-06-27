/**
 * @jest-environment jsdom
 */
var { kurlar, buildCurrencyRowsHtml, updateCurrencyPrices } = require('../src/currencies');

describe('kurlar currency list', function () {
  test('contains 11 currencies', function () {
    expect(kurlar.length).toBe(11);
  });

  test('each entry has id, code, and name', function () {
    kurlar.forEach(function (c) {
      expect(c).toHaveProperty('id');
      expect(c).toHaveProperty('code');
      expect(c).toHaveProperty('name');
      expect(typeof c.id).toBe('string');
      expect(typeof c.code).toBe('string');
      expect(typeof c.name).toBe('string');
    });
  });

  test('ids are unique', function () {
    var ids = kurlar.map(function (c) { return c.id; });
    var unique = ids.filter(function (v, i, a) { return a.indexOf(v) === i; });
    expect(unique.length).toBe(ids.length);
  });

  test('codes are two-letter ISO codes', function () {
    kurlar.forEach(function (c) {
      expect(c.code).toMatch(/^[a-z]{2}$/);
    });
  });

  test('contains expected major currencies', function () {
    var ids = kurlar.map(function (c) { return c.id; });
    expect(ids).toContain('usd');
    expect(ids).toContain('eur');
    expect(ids).toContain('gbp');
    expect(ids).toContain('jpy');
  });
});

describe('buildCurrencyRowsHtml', function () {
  test('returns empty string for empty list', function () {
    expect(buildCurrencyRowsHtml([])).toBe('');
  });

  test('generates correct number of price-row divs', function () {
    var html = buildCurrencyRowsHtml(kurlar);
    var matches = html.match(/class="price-row"/g);
    expect(matches.length).toBe(11);
  });

  test('generates correct buy/sell element ids', function () {
    var subset = [{ id: 'usd', code: 'us', name: 'DOLLAR' }];
    var html = buildCurrencyRowsHtml(subset);
    expect(html).toContain('id="b-usd"');
    expect(html).toContain('id="s-usd"');
  });

  test('includes currency name in output', function () {
    var subset = [{ id: 'eur', code: 'eu', name: 'EURO' }];
    var html = buildCurrencyRowsHtml(subset);
    expect(html).toContain('EURO');
  });

  test('includes flag image with correct country code', function () {
    var subset = [{ id: 'gbp', code: 'gb', name: 'POUND' }];
    var html = buildCurrencyRowsHtml(subset);
    expect(html).toContain('https://flagcdn.comgb.png');
  });

  test('sets initial price to 0.000', function () {
    var subset = [{ id: 'chf', code: 'ch', name: 'FRANC' }];
    var html = buildCurrencyRowsHtml(subset);
    expect(html).toContain('>0.000</div>');
  });

  test('applies buy-color and sell-color classes', function () {
    var subset = [{ id: 'cad', code: 'ca', name: 'CAD' }];
    var html = buildCurrencyRowsHtml(subset);
    expect(html).toContain('buy-color');
    expect(html).toContain('sell-color');
  });
});

describe('updateCurrencyPrices', function () {
  var container;

  beforeEach(function () {
    document.body.innerHTML = '';
    container = document.createElement('div');
    container.innerHTML = buildCurrencyRowsHtml(kurlar);
    document.body.appendChild(container);
  });

  test('updates buy and sell prices from data', function () {
    var data = { buy_usd: '45.000', sell_usd: '46.990' };
    var result = updateCurrencyPrices(data, kurlar, document);
    expect(result).toBe(true);
    expect(document.getElementById('b-usd').innerText).toBe('45.000');
    expect(document.getElementById('s-usd').innerText).toBe('46.990');
  });

  test('returns false for null data', function () {
    expect(updateCurrencyPrices(null, kurlar, document)).toBe(false);
  });

  test('does not crash when data has no matching keys', function () {
    var data = { buy_xyz: '1.000', sell_xyz: '2.000' };
    var result = updateCurrencyPrices(data, kurlar, document);
    expect(result).toBe(false);
  });

  test('updates multiple currencies at once', function () {
    var data = {
      buy_usd: '45.000', sell_usd: '46.990',
      buy_eur: '51.300', sell_eur: '53.750',
      buy_gbp: '59.000', sell_gbp: '62.500'
    };
    updateCurrencyPrices(data, kurlar, document);
    expect(document.getElementById('b-eur').innerText).toBe('51.300');
    expect(document.getElementById('s-gbp').innerText).toBe('62.500');
  });

  test('only updates buy if sell is missing', function () {
    var data = { buy_jpy: '0.200' };
    updateCurrencyPrices(data, kurlar, document);
    expect(document.getElementById('b-jpy').innerText).toBe('0.200');
    expect(document.getElementById('s-jpy').textContent).toBe('0.000');
  });

  test('only updates sell if buy is missing', function () {
    var data = { sell_cad: '34.500' };
    updateCurrencyPrices(data, kurlar, document);
    expect(document.getElementById('b-cad').textContent).toBe('0.000');
    expect(document.getElementById('s-cad').innerText).toBe('34.500');
  });

  test('handles zero values by not updating (falsy string "0.000")', function () {
    var data = { buy_sek: '0.000', sell_sek: '0.000' };
    updateCurrencyPrices(data, kurlar, document);
    expect(document.getElementById('b-sek').innerText).toBe('0.000');
  });

  test('handles partial currency list', function () {
    var subset = [{ id: 'usd', code: 'us', name: 'USD' }];
    var data = { buy_usd: '99.000', sell_usd: '100.000', buy_eur: '50.000', sell_eur: '51.000' };
    updateCurrencyPrices(data, subset, document);
    expect(document.getElementById('b-usd').innerText).toBe('99.000');
  });
});
