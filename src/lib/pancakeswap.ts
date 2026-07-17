import { readContract, waitForTransactionReceipt, writeContract, getPublicClient } from '@wagmi/core';
import { parseUnits, formatUnits, type Address } from 'viem';
import { wagmiConfig } from './wagmi';
import { WBNB_ADDRESS } from './tokens';

export const PANCAKE_ROUTER_V2: Address = '0x10ED43C718714eb63d5aA57B78B54704E256024';

export const ROUTER_ABI = [
  {
    name: 'getAmountsOut',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'amountIn', type: 'uint256' },
      { name: 'path', type: 'address[]' },
    ],
    outputs: [{ name: 'amounts', type: 'uint256[]' }],
  },
  {
    name: 'swapExactETHForTokens',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'amountOutMin', type: 'uint256' },
      { name: 'path', type: 'address[]' },
      { name: 'to', type: 'address' },
      { name: 'deadline', type: 'uint256' },
    ],
    outputs: [{ name: 'amounts', type: 'uint256[]' }],
  },
  {
    name: 'swapExactTokensForETH',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'amountIn', type: 'uint256' },
      { name: 'amountOutMin', type: 'uint256' },
      { name: 'path', type: 'address[]' },
      { name: 'to', type: 'address' },
      { name: 'deadline', type: 'uint256' },
    ],
    outputs: [{ name: 'amounts', type: 'uint256[]' }],
  },
  {
    name: 'swapExactTokensForTokens',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'amountIn', type: 'uint256' },
      { name: 'amountOutMin', type: 'uint256' },
      { name: 'path', type: 'address[]' },
      { name: 'to', type: 'address' },
      { name: 'deadline', type: 'uint256' },
    ],
    outputs: [{ name: 'amounts', type: 'uint256[]' }],
  },
] as const;

export const ERC20_ABI = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }],
  },
] as const;

const NATIVE = '0x0000000000000000000000000000000000000000';

function pathFor(fromAddr: string, toAddr: string): Address[] {
  const from = fromAddr === NATIVE ? WBNB_ADDRESS : fromAddr;
  const to = toAddr === NATIVE ? WBNB_ADDRESS : toAddr;
  return [from as Address, to as Address];
}

export async function getAmountsOut(fromAddr: string, toAddr: string, amountIn: bigint): Promise<bigint[]> {
  const path = pathFor(fromAddr, toAddr);
  const result = await readContract(wagmiConfig, {
    address: PANCAKE_ROUTER_V2,
    abi: ROUTER_ABI,
    functionName: 'getAmountsOut',
    args: [amountIn, path],
  });
  return result as bigint[];
}

export async function getAllowance(tokenAddr: string, owner: Address): Promise<bigint> {
  if (tokenAddr === NATIVE) return BigInt(2) ** BigInt(255);
  const result = await readContract(wagmiConfig, {
    address: tokenAddr as Address,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [owner, PANCAKE_ROUTER_V2],
  });
  return result as bigint;
}

export async function getBalance(tokenAddr: string, owner: Address): Promise<bigint> {
  if (tokenAddr === NATIVE) {
    const client = getPublicClient(wagmiConfig);
    if (!client) return BigInt(0);
    return await client.getBalance({ address: owner });
  }
  const result = await readContract(wagmiConfig, {
    address: tokenAddr as Address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [owner],
  });
  return result as bigint;
}

export async function approveToken(tokenAddr: string, amount: bigint): Promise<string> {
  const hash = await writeContract(wagmiConfig, {
    address: tokenAddr as Address,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [PANCAKE_ROUTER_V2, amount],
  });
  await waitForTransactionReceipt(wagmiConfig, { hash });
  return hash;
}

export async function executeSwap(params: {
  fromAddr: string;
  toAddr: string;
  amountIn: bigint;
  amountOutMin: bigint;
  to: Address;
}): Promise<string> {
  const { fromAddr, toAddr, amountIn, amountOutMin, to } = params;
  const path = pathFor(fromAddr, toAddr);
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 60 * 20);

  let hash: string;
  if (fromAddr === NATIVE) {
    hash = await writeContract(wagmiConfig, {
      address: PANCAKE_ROUTER_V2,
      abi: ROUTER_ABI,
      functionName: 'swapExactETHForTokens',
      args: [amountOutMin, path, to, deadline],
      value: amountIn,
    });
  } else if (toAddr === NATIVE) {
    hash = await writeContract(wagmiConfig, {
      address: PANCAKE_ROUTER_V2,
      abi: ROUTER_ABI,
      functionName: 'swapExactTokensForETH',
      args: [amountIn, amountOutMin, path, to, deadline],
    });
  } else {
    hash = await writeContract(wagmiConfig, {
      address: PANCAKE_ROUTER_V2,
      abi: ROUTER_ABI,
      functionName: 'swapExactTokensForTokens',
      args: [amountIn, amountOutMin, path, to, deadline],
    });
  }
  await waitForTransactionReceipt(wagmiConfig, { hash });
  return hash;
}

export { parseUnits, formatUnits };
