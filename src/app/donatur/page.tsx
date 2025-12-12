'use client';

import React, { useState, useEffect } from 'react';
import DonaturNavbar from '@/components/donatur/DonaturNavbar';
import { ConnectWalletButton } from '@/components/ConnectWalletButton';

interface Project {
  id: number;
  title: string;
  organization: string;
  icon: string;
}

interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: 'donatur' | 'relawan' | 'admin' | 'ngo';
  wallet_address?: string | null;
}

export default function DonaturDashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [totalDonasi, setTotalDonasi] = useState<number>(0);
  const [totalTTK, setTotalTTK] = useState<number>(0); // masih dipakai kalau mau ditaruh di tempat lain nanti
  const [user, setUser] = useState<CurrentUser | null>(null);

  const [onchainBalance, setOnchainBalance] = useState<number | null>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState<boolean>(false);
  const [errorBalance, setErrorBalance] = useState<string | null>(null);

  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [errorDashboard, setErrorDashboard] = useState<string | null>(null);

  const API_DONATUR_BASE_URL = 'http://localhost:3001/api/donatur';
  const API_BASE = 'http://localhost:3001';

  // Ambil user dari localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentUserStr = localStorage.getItem('currentUser');
    if (!currentUserStr) return;

    try {
      const parsed = JSON.parse(currentUserStr) as CurrentUser;
      setUser(parsed);
    } catch (e) {
      console.error('Gagal parse currentUser:', e);
    }
  }, []);

  // FETCH DASHBOARD
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setIsLoadingDashboard(true);
        setErrorDashboard(null);

        const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
        const currentUserStr = typeof window !== 'undefined' ? localStorage.getItem('currentUser') : null;

        if (!token || !currentUserStr) {
          setErrorDashboard('Sesi habis. Silakan login kembali sebagai donatur.');
          return;
        }

        const currentUser = JSON.parse(currentUserStr);
        const userId = currentUser.id;

        const res = await fetch(`${API_DONATUR_BASE_URL}/${userId}/dashboard`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Gagal load dashboard (${res.status})`);
        }

        const data = await res.json();

        setTotalDonasi(data.total_donasi || 0);
        setTotalTTK(data.total_reward_ttk || 0);

        const mappedProjects: Project[] = (data.projects || []).map((p: any) => ({
          id: p.id,
          title: p.title,
          organization: p.organization_name || 'Organisasi Rahasia',
          icon: '🌳',
        }));

        setProjects(mappedProjects);
      } catch (err: any) {
        console.error('Error fetch dashboard donatur:', err);
        setErrorDashboard(err.message || 'Terjadi kesalahan saat memuat dashboard.');
      } finally {
        setIsLoadingDashboard(false);
      }
    };

    fetchDashboard();
  }, []);

  // FETCH SALDO TTK ON-CHAIN (buat ditampilkan di stats)
  useEffect(() => {
    const fetchOnchainBalance = async () => {
      if (!user?.wallet_address) {
        setOnchainBalance(null);
        return;
      }

      try {
        setIsLoadingBalance(true);
        setErrorBalance(null);

        const res = await fetch(`${API_BASE}/dev/balance/${user.wallet_address}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Gagal load saldo on-chain (${res.status})`);
        }

        const data = await res.json();
        const balanceNumber = parseFloat(data.balance);
        setOnchainBalance(Number.isFinite(balanceNumber) ? balanceNumber : 0);
      } catch (err: any) {
        console.error('Error fetch onchain balance:', err);
        setErrorBalance(err.message || 'Gagal memuat saldo on-chain.');
      } finally {
        setIsLoadingBalance(false);
      }
    };

    fetchOnchainBalance();
  }, [user?.wallet_address]);

  // =======================
  //  DATA UNTUK KARTU STATS
  // =======================

  const statsData = [
    {
      title: 'Total Donasi',
      value: `Rp ${totalDonasi.toLocaleString('id-ID')}`,
      icon: '💰',
      color: 'from-green-400 to-green-600',
    },
    {
      title: 'Jumlah Proyek',
      value: `${projects.length} Proyek`,
      icon: '📦',
      color: 'from-purple-400 to-purple-600',
    },
    {
      title: 'Saldo TTK (On-chain)', // 👉 ini sekarang pakai saldo smart contract
      value: (() => {
        if (!user?.wallet_address) return 'Hubungkan wallet';
        if (isLoadingBalance) return 'Memuat...';
        if (errorBalance) return 'Gagal memuat saldo';
        const val = onchainBalance ?? 0;
        return `${val.toLocaleString('id-ID', { maximumFractionDigits: 4 })} TTK`;
      })(),
      icon: '🎁',
      color: 'from-blue-400 to-blue-600',
    },
  ];

  return (
    <main className="w-full min-h-screen pb-20 bg-gray-50">
      <DonaturNavbar />

      {/* HERO */}
      <section className="w-full bg-gradient-to-br from-[#6A6AFB] to-[#8A4FFF] px-6 py-16 text-white">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold">Selamat Datang{user?.name ? `, ${user.name}` : ', Donatur!'}</h2>
            <p className="text-white/80 mt-2">Terima kasih telah berkontribusi untuk bumi yang lebih hijau.</p>
          </div>

          {/* Tombol Connect MetaMask (wallet address ditampilkan di dalam komponen ini) */}
          <div className="mt-4 md:mt-0">
            <ConnectWalletButton />
          </div>
        </div>
      </section>

      {/* STATISTIK */}
      <section className="max-w-6xl mx-auto px-6 -mt-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {statsData.map((item, i) => (
            <div key={i} className="bg-white shadow-md rounded-xl p-6 flex items-center gap-4 hover:shadow-xl transition">
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-3xl text-white shadow`}>{item.icon}</div>

              <div>
                <p className="text-gray-500 text-sm">{item.title}</p>
                <p className="text-xl font-bold text-gray-800">{isLoadingDashboard && i !== 2 ? '...' : item.value}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PROYEK YANG DIDUKUNG */}
      <section className="max-w-6xl mx-auto px-6 mt-14">
        <h3 className="text-2xl font-bold text-purple-700 mb-6">Proyek yang Kamu Dukung</h3>

        {isLoadingDashboard && (
          <div className="text-center p-8 bg-white rounded-xl shadow">
            <p className="text-gray-600">Memuat data proyek dan donasi...</p>
          </div>
        )}

        {errorDashboard && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-sm mb-4">
            <p className="font-bold">Error!</p>
            <p>{errorDashboard}</p>
          </div>
        )}

        {!isLoadingDashboard && !errorDashboard && projects.length === 0 && (
          <div className="text-center p-8 bg-yellow-50 border-yellow-300 border rounded-xl">
            <p className="text-yellow-700 font-medium">Belum ada proyek yang kamu dukung saat ini.</p>
          </div>
        )}

        {!isLoadingDashboard && !errorDashboard && projects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {projects.map((p) => (
              <div key={p.id} className="bg-white rounded-xl shadow hover:shadow-xl transition overflow-hidden">
                <div className="h-36 bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-6xl">{p.icon}</div>

                <div className="p-5">
                  <h4 className="text-lg font-bold">{p.title}</h4>
                  <p className="text-sm text-gray-600">Oleh: {p.organization}</p>

                  <a href={`/proyek/${p.id}`} className="mt-4 block bg-green-500 text-white py-2 rounded-lg text-center hover:bg-green-600 transition font-medium">
                    Lihat Detail
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
