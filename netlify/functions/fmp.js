// Netlify Function — FMP Stable API Proxy
// New accounts (after Aug 31 2025) must use /stable/ base URL
// This proxies all FMP calls server-side to fix CORS

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Content-Type': 'application/json',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const params = event.queryStringParameters || {};
  const fmpKey = params.key;
  const symbol = params.symbol;
  const type = params.type; // quote, key-metrics, cash-flow, dcf, ratios, profile, search, historical

  if (!fmpKey || !type) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing key or type' }) };
  }

  const BASE = 'https://financialmodelingprep.com/stable';
  let url;

  try {
    switch (type) {
      case 'quote':
        url = `${BASE}/quote?symbol=${symbol}&apikey=${fmpKey}`;
        break;
      case 'key-metrics':
        url = `${BASE}/key-metrics-ttm?symbol=${symbol}&apikey=${fmpKey}`;
        break;
      case 'cash-flow':
        url = `${BASE}/cash-flow-statement?symbol=${symbol}&limit=5&apikey=${fmpKey}`;
        break;
      case 'dcf':
        url = `${BASE}/discounted-cash-flow?symbol=${symbol}&apikey=${fmpKey}`;
        break;
      case 'ratios':
        url = `${BASE}/ratios-ttm?symbol=${symbol}&apikey=${fmpKey}`;
        break;
      case 'profile':
        url = `${BASE}/profile?symbol=${symbol}&apikey=${fmpKey}`;
        break;
      case 'search':
        url = `${BASE}/search-symbol?query=${encodeURIComponent(symbol)}&limit=15&apikey=${fmpKey}`;
        break;
      case 'historical':
        const from = params.from || '2020-01-01';
        url = `${BASE}/historical-price-eod/line?symbol=${symbol}&from=${from}&apikey=${fmpKey}`;
        break;
      case 'historical-pe':
        url = `${BASE}/ratios?symbol=${symbol}&limit=5&apikey=${fmpKey}`;
        break;
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Unknown type: ' + type }) };
    }

    const response = await fetch(url, {
      headers: { 'User-Agent': 'MoatPro/1.0' },
    });

    const text = await response.text();
    let data;
    try { data = JSON.parse(text); }
    catch { data = { error: 'Invalid JSON', raw: text.slice(0, 300) }; }

    return { statusCode: response.status, headers, body: JSON.stringify(data) };

  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
