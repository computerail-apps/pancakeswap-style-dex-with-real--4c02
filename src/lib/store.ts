import { create } from 'zustand';
import type { Token } from './tokens';

interface SwapStore {
  fromToken: Token | null;
  toToken: Token | null;
  setFromToken: (t: Token) => void;
  setToToken: (t: Token) => void;
  swapDirection: () => void;
}

export const useSwapStore = create<SwapStore>((set, get) => ({
  fromToken: null,
  toToken: null,
  setFromToken: (t) => set({ fromToken: t }),
  setToToken: (t) => set({ toToken: t }),
  swapDirection: () => {
    const { fromToken, toToken } = get();
    set({ fromToken: toToken, toToken: fromToken });
  },
}));
