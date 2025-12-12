'use client';

import React from 'react';
import { useWallet } from '../hooks/useWallet';

function shorten(addr: string) {
  return addr.slice(0, 6) + '...' + addr.slice(-4);
}

export const ConnectWalletButton: React.FC = () => {
  const { account, isMetamaskInstalled, isConnecting, connectWallet } = useWallet();

  if (!isMetamaskInstalled) {
    return (
      <button disabled className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-300 text-gray-700 cursor-not-allowed text-sm">
        <span>🦊</span>
        <span>Install MetaMask dulu</span>
      </button>
    );
  }

  return (
    <button
      onClick={connectWallet}
      disabled={isConnecting}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition
        ${isConnecting ? 'bg-gray-400 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-700'}`}
    >
      <span>🦊</span>
      {account ? (
        <>
          <span>{isConnecting ? 'Menghubungkan...' : 'Ganti Wallet'}</span>
          <span className="font-mono bg-white/20 px-2 py-0.5 rounded-md">{account}</span>
        </>
      ) : (
        <span>{isConnecting ? 'Menghubungkan...' : 'Connect MetaMask'}</span>
      )}
    </button>
  );
};
