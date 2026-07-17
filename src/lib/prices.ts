const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';
const WBNB_ADDRESS = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';

// CoinGecko doesn't index the zero address (native BNB), so we substitute WBNB's contract
// which trades 1:1 in USD terms with native BNB for reference display purposes.
export async function fetchUsdPrices(addresses: string[]): Promise<Record<string, number>> {
  if (addresses.length === 0) return {};
  const mapped = addresses.map((a) =>
    a === '0x0000000000000000000000000000000000000000' ? WBNB_ADDRESS : a
  );
  const unique = Array.from(new Set(mapped.map((a) => a.toLowerCase())));
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += 50) chunks.push(unique.slice(i, i + 50));

  const result: Record<string, number> = {};
  for (const chunk of chunks) {
    const url = `${COINGECKO_BASE}/simple/token_price/binance-smart-chain?contract_addresses=${chunk.join(',')}&vs_currencies=usd`;
    const res = await fetch(url);
    if (!res.ok) continue;
    const json = await res.json();
    for (const addr of chunk) {
      if (json[addr]?.usd != null) result[addr] = json[addr].usd;
    }
  }

  // Map back: native BNB gets WBNB's price too
  const final: Record<string, number> = {};
  for (const orig of addresses) {
    const lookupAddr = orig === '0x0000000000000000000000000000000000000000' ? WBNB_ADDRESS.toLowerCase() : orig.toLowerCase();
    if (result[lookupAddr] != null) final[orig.toLowerCase()] = result[lookupAddr];
  }
  return final;
}
