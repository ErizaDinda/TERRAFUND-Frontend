'use client';

import { useState, useCallback, useEffect } from 'react';

declare global {
  interface Window {
    ethereum?: any;
  }
}

const API_BASE = 'http://localhost:3001';

interface UseWalletResult {
  account: string | null;
  isMetamaskInstalled: boolean;
  isConnecting: boolean;
  connectWallet: () => Promise<void>;
}

export function useWallet(): UseWalletResult {
  const [account, setAccount] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const isMetamaskInstalled = typeof window !== 'undefined' && !!window.ethereum;

  // helper: sync ke backend + localStorage
  const syncAccountToBackend = useCallback(async (selectedAccount: string) => {
    const token = localStorage.getItem('authToken');
    const rawUser = localStorage.getItem('currentUser');

    if (!token || !rawUser) {
      console.warn('Belum login, tidak sync wallet ke backend.');
      return;
    }

    const currentUser = JSON.parse(rawUser) as { id: number; [key: string]: any };

    const resp = await fetch(`${API_BASE}/api/users/${currentUser.id}/wallet`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ wallet_address: selectedAccount }),
    });

    const data = await resp.json();

    if (!resp.ok) {
      console.error('Update wallet gagal:', data);
      alert(data.message || 'Gagal menghubungkan wallet di server.');
      return;
    }

    // Update localStorage
    localStorage.setItem(
      'currentUser',
      JSON.stringify({
        ...currentUser,
        wallet_address: selectedAccount,
      })
    );
  }, []);

  // pertama kali load, coba baca wallet tersimpan dari localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const rawUser = localStorage.getItem('currentUser');
    if (!rawUser) return;

    try {
      const user = JSON.parse(rawUser) as { wallet_address?: string | null };
      if (user.wallet_address) {
        setAccount(user.wallet_address);
      }
    } catch (e) {
      console.error('Gagal parse currentUser:', e);
    }
  }, []);

  // listen perubahan akun dari MetaMask (kalau user ganti manual)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;

    const handleAccountsChanged = async (accounts: string[]) => {
      const newAcc = accounts[0] || null;
      setAccount(newAcc || null);

      if (newAcc) {
        try {
          await syncAccountToBackend(newAcc);
        } catch (e) {
          console.error('Gagal sync account setelah accountsChanged:', e);
        }
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);

    return () => {
      if (window.ethereum && window.ethereum.removeListener) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      }
    };
  }, [syncAccountToBackend]);

  const connectWallet = useCallback(async () => {
    try {
      if (!window.ethereum) {
        alert('MetaMask tidak ditemukan. Install dulu extension-nya.');
        return;
      }

      setIsConnecting(true);

      let accounts: string[] = [];

      if (!account) {
        // belum pernah connect → flow normal
        accounts = await window.ethereum.request({
          method: 'eth_requestAccounts',
        });
      } else {
        // SUDAH connect → minta ulang permission biar MetaMask buka UI pilih akun
        await window.ethereum.request({
          method: 'wallet_requestPermissions',
          params: [{ eth_accounts: {} }],
        });

        accounts = await window.ethereum.request({
          method: 'eth_requestAccounts',
        });
      }

      const selectedAccount = (accounts && accounts[0]) || null;

      if (!selectedAccount) {
        alert('Tidak ada akun yang dipilih di MetaMask.');
        return;
      }

      setAccount(selectedAccount);

      // sync ke backend + localStorage
      await syncAccountToBackend(selectedAccount);

      // (opsional) kasih notifikasi dulu
      // alert('Wallet terhubung: ' + selectedAccount);

      // 👉 HABIS GANTI / CONNECT, REFRESH HALAMAN
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    } catch (err: any) {
      console.error('connectWallet error:', err);
      if (err?.code === 4001) {
        console.log('User membatalkan permintaan.');
      } else {
        alert(err?.message || 'Gagal connect ke MetaMask.');
      }
    } finally {
      setIsConnecting(false);
    }
  }, [account, syncAccountToBackend]);

  return {
    account,
    isMetamaskInstalled,
    isConnecting,
    connectWallet,
  };
}
