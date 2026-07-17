export interface Token {
  name: string;
  symbol: string;
  address: string;
  decimals: number;
  logoURI: string;
  chainId: number;
}

export const NATIVE_BNB: Token = {
  name: 'BNB',
  symbol: 'BNB',
  address: '0x00000000000000000000000000000000000000',
  decimals: 18,
  logoURI: 'https://tokens.pancakeswap.finance/images/0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c.png',
  chainId: 56,
};

export const WBNB_ADDRESS = '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c';

const TOKEN_LIST_URL = 'https://tokens.pancakeswap.finance/pancakeswap-extended.json';

export async function fetchTokenList(): Promise<Token[]> {
  const res = await fetch(TOKEN_LIST_URL);
  if (!res.ok) throw new Error('Failed to load PancakeSwap token list');
  const json = await res.json();
  const tokens = (json.tokens as Token[]).filter((t) => t.chainId === 56);
  return [NATIVE_BNB, ...tokens];
}
