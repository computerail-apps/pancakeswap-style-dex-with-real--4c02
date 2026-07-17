import { createConfig, http } from 'wagmi';
import { bsc } from 'wagmi/chains';
import { injected, walletConnect } from 'wagmi/connectors';

const projectId = 'caneswap-public-demo';

export const wagmiConfig = createConfig({
  chains: [bsc],
  transports: {
    [bsc.id]: http('https://bsc-dataseed.binance.org'),
  },
  connectors: [
    injected(),
    walletConnect({ projectId, showQrModal: true }),
  ],
});
