var kurlar = [
  { id: 'usd', code: 'us', name: 'AMERİKAN DOLARI' },
  { id: 'eur', code: 'eu', name: 'EURO' },
  { id: 'chf', code: 'ch', name: 'İSVİÇRE FRANGI' },
  { id: 'gbp', code: 'gb', name: 'İNGİLTERE STERLİNİ' },
  { id: 'cad', code: 'ca', name: 'KANADA DOLARI' },
  { id: 'aud', code: 'au', name: 'AVUSTRALYA DOLARI' },
  { id: 'jpy', code: 'jp', name: 'JAPON YENİ' },
  { id: 'sar', code: 'sa', name: 'S. ARABİSTAN RİYALİ' },
  { id: 'sek', code: 'se', name: 'İSVEÇ KRONU' },
  { id: 'dkk', code: 'dk', name: 'DANİMARKA KRONU' },
  { id: 'nok', code: 'no', name: 'NORVEÇ KRONU' }
];

function buildCurrencyRowsHtml(currencyList) {
  var html = '';
  for (var i = 0; i < currencyList.length; i++) {
    html +=
      '<div class="price-row">' +
        '<div class="asset-name">' +
          '<img class="country-flag-img" src="https://flagcdn.com' + currencyList[i].code + '.png">' +
          '<span>' + currencyList[i].name + '</span>' +
        '</div>' +
        '<div class="asset-price buy-color" id="b-' + currencyList[i].id + '">0.000</div>' +
        '<div class="asset-price sell-color" id="s-' + currencyList[i].id + '">0.000</div>' +
      '</div>';
  }
  return html;
}

function updateCurrencyPrices(data, currencyList, doc) {
  if (!data) return false;
  var updated = false;
  for (var j = 0; j < currencyList.length; j++) {
    var buyKey = 'buy_' + currencyList[j].id;
    var sellKey = 'sell_' + currencyList[j].id;
    if (data[buyKey]) {
      var bEl = doc.getElementById('b-' + currencyList[j].id);
      if (bEl) { bEl.innerText = data[buyKey]; updated = true; }
    }
    if (data[sellKey]) {
      var sEl = doc.getElementById('s-' + currencyList[j].id);
      if (sEl) { sEl.innerText = data[sellKey]; updated = true; }
    }
  }
  return updated;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { kurlar: kurlar, buildCurrencyRowsHtml: buildCurrencyRowsHtml, updateCurrencyPrices: updateCurrencyPrices };
}
