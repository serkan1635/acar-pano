var fs = require('fs');
var path = require('path');
var { parseKurlarData, extractBuyPrice, extractSellPrice, getAllAssetIds, validatePriceData } = require('../src/dataParser');

var sampleJson = fs.readFileSync(path.join(__dirname, '..', 'kurlar.json'), 'utf8');

describe('parseKurlarData', function () {
  test('parses valid JSON string', function () {
    var result = parseKurlarData(sampleJson);
    expect(result).not.toBeNull();
    expect(typeof result).toBe('object');
  });

  test('returns null for invalid JSON', function () {
    expect(parseKurlarData('not json')).toBeNull();
    expect(parseKurlarData('{broken')).toBeNull();
    expect(parseKurlarData('')).toBeNull();
  });

  test('parsed data contains expected currency keys', function () {
    var data = parseKurlarData(sampleJson);
    expect(data).toHaveProperty('buy_usd');
    expect(data).toHaveProperty('sell_usd');
    expect(data).toHaveProperty('buy_eur');
    expect(data).toHaveProperty('sell_eur');
  });

  test('parsed data contains expected gold keys', function () {
    var data = parseKurlarData(sampleJson);
    expect(data).toHaveProperty('buy_ons');
    expect(data).toHaveProperty('sell_ons');
    expect(data).toHaveProperty('buy_gram');
    expect(data).toHaveProperty('sell_gram');
  });

  test('all values are strings', function () {
    var data = parseKurlarData(sampleJson);
    Object.keys(data).forEach(function (key) {
      expect(typeof data[key]).toBe('string');
    });
  });

  test('parses minimal JSON object', function () {
    var result = parseKurlarData('{"buy_usd":"1.00"}');
    expect(result).toEqual({ buy_usd: '1.00' });
  });
});

describe('extractBuyPrice', function () {
  var data;
  beforeAll(function () { data = parseKurlarData(sampleJson); });

  test('extracts buy price for USD', function () {
    expect(extractBuyPrice(data, 'usd')).toBe('45.000');
  });

  test('extracts buy price for gold ons', function () {
    expect(extractBuyPrice(data, 'ons')).toBe('2.345,50');
  });

  test('returns null for unknown asset', function () {
    expect(extractBuyPrice(data, 'btc')).toBeNull();
  });

  test('returns null for null data', function () {
    expect(extractBuyPrice(null, 'usd')).toBeNull();
  });
});

describe('extractSellPrice', function () {
  var data;
  beforeAll(function () { data = parseKurlarData(sampleJson); });

  test('extracts sell price for EUR', function () {
    expect(extractSellPrice(data, 'eur')).toBe('53.750');
  });

  test('extracts sell price for gold gram', function () {
    expect(extractSellPrice(data, 'gram')).toBe('6.250,00');
  });

  test('returns null for unknown asset', function () {
    expect(extractSellPrice(data, 'abc')).toBeNull();
  });

  test('returns null for null data', function () {
    expect(extractSellPrice(null, 'eur')).toBeNull();
  });
});

describe('getAllAssetIds', function () {
  test('extracts all unique asset ids from data', function () {
    var data = parseKurlarData(sampleJson);
    var ids = getAllAssetIds(data);
    expect(ids).toContain('usd');
    expect(ids).toContain('eur');
    expect(ids).toContain('ons');
    expect(ids).toContain('gram');
    expect(ids).toContain('cumhuriyet');
  });

  test('ids are unique (no duplicates)', function () {
    var data = parseKurlarData(sampleJson);
    var ids = getAllAssetIds(data);
    var unique = ids.filter(function (v, i, a) { return a.indexOf(v) === i; });
    expect(unique.length).toBe(ids.length);
  });

  test('returns empty array for null data', function () {
    expect(getAllAssetIds(null)).toEqual([]);
  });

  test('returns expected count of asset ids', function () {
    var data = parseKurlarData(sampleJson);
    var ids = getAllAssetIds(data);
    expect(ids.length).toBe(18);
  });
});

describe('validatePriceData', function () {
  var data;
  beforeAll(function () { data = parseKurlarData(sampleJson); });

  test('validates when all required ids are present', function () {
    var result = validatePriceData(data, ['usd', 'eur', 'gbp']);
    expect(result.valid).toBe(true);
    expect(result.missing).toEqual([]);
  });

  test('reports missing ids', function () {
    var result = validatePriceData(data, ['usd', 'btc', 'eth']);
    expect(result.valid).toBe(false);
    expect(result.missing).toContain('btc');
    expect(result.missing).toContain('eth');
    expect(result.missing).not.toContain('usd');
  });

  test('treats zero-value strings as present (truthy)', function () {
    var result = validatePriceData(data, ['sek', 'dkk', 'nok']);
    expect(result.valid).toBe(true);
    expect(result.missing).toEqual([]);
  });

  test('returns all ids as missing for null data', function () {
    var result = validatePriceData(null, ['usd', 'eur']);
    expect(result.valid).toBe(false);
    expect(result.missing).toEqual(['usd', 'eur']);
  });

  test('validates successfully with empty required list', function () {
    var result = validatePriceData(data, []);
    expect(result.valid).toBe(true);
    expect(result.missing).toEqual([]);
  });

  test('validates gold assets', function () {
    var result = validatePriceData(data, ['ons', 'gram', 'ceyrek']);
    expect(result.valid).toBe(true);
    expect(result.missing).toEqual([]);
  });
});
