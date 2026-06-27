/**
 * Shared utilities for Acar Doviz price board pages.
 *
 * Each page defines an `items` array and a `buildIcon(item)` function,
 * then calls the helpers below to render rows and start live data refresh.
 */

/**
 * Render price rows into a container element.
 *
 * @param {string}   containerId  - DOM id of the list container
 * @param {Array}    items        - Array of item objects (must have `id` and `name`)
 * @param {Function} buildIcon    - (item) => HTML string for the row icon
 * @param {string}   idPrefix     - prefix for buy/sell element ids (e.g. '' or 'gold-')
 */
function renderRows(containerId, items, buildIcon, idPrefix) {
    var container = document.getElementById(containerId);
    if (!container) return;

    var html = '';
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        html +=
            '<div class="price-row">' +
                '<div class="asset-name">' + buildIcon(item) + '<span>' + item.name + '</span></div>' +
                '<div class="asset-price buy-color" id="' + idPrefix + 'b-' + item.id + '">0.000</div>' +
                '<div class="asset-price sell-color" id="' + idPrefix + 's-' + item.id + '">0.000</div>' +
            '</div>';
    }
    container.innerHTML = html;
}

/**
 * Fetch prices from kurlar.json and update the DOM.
 *
 * @param {Array}  items    - Array of item objects (must have `id`)
 * @param {string} idPrefix - prefix used in renderRows for element ids
 */
function fetchPrices(items, idPrefix) {
    var xhr = new XMLHttpRequest();
    xhr.open("GET", "kurlar.json?t=" + new Date().getTime(), true);
    xhr.onreadystatechange = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            var data = JSON.parse(xhr.responseText);
            if (!data) return;
            for (var j = 0; j < items.length; j++) {
                var id = items[j].id;
                var bEl = document.getElementById(idPrefix + 'b-' + id);
                var sEl = document.getElementById(idPrefix + 's-' + id);
                if (bEl && data['buy_' + id])  bEl.innerText = data['buy_' + id];
                if (sEl && data['sell_' + id]) sEl.innerText = data['sell_' + id];
            }
        }
    };
    xhr.send();
}

/**
 * Start auto-refreshing prices at a given interval.
 *
 * @param {Array}  items      - Array of item objects
 * @param {string} idPrefix   - prefix used in renderRows for element ids
 * @param {number} intervalMs - refresh interval in milliseconds
 */
function startAutoRefresh(items, idPrefix, intervalMs) {
    fetchPrices(items, idPrefix);
    setInterval(function () {
        fetchPrices(items, idPrefix);
    }, intervalMs);
}
