'use client';

import React, { useEffect, useState } from 'react';
import RelawanNavbar from '@/components/Relawan/RelawanNavbar';
import Link from 'next/link';
import { DollarSign, Check, Hourglass, Trophy, MapPin, Loader2 } from 'lucide-react';
import { ConnectWalletButton } from '@/components/ConnectWalletButton'; // ⬅️ sesuaikan path kalau beda

const BG_COLORS = ['bg-green-500', 'bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-teal-500'];
const ICONS = ['🌱', '💧', '📚', '🌍', '🤝'];

const API_BASE = 'http://localhost:3001';

interface MissionFromApi {
  id: number;
  title: string;
  organization_name: string | null;
  location: string | null;
  status: 'active' | 'completed' | string;
  hours: number | null;
}

interface DashboardResponse {
  name: string;
  level: number;
  xp: number;
  total_reward_ttk: number;
  missions_done: number;
  missions_active: number;
  missions: MissionFromApi[];
}

interface MissionCard {
  id: number;
  title: string;
  org: string;
  location: string;
  status: 'active' | 'completed' | string;
  hours: number;
  icon: string;
  color: string;
}

interface StatsState {
  tokenOffchain: number; // total_reward_ttk dari backend
  completedMissions: number;
  activeMissionsCount: number;
  levelText: string;
  xp: number;
}

export default function RelawanDashboard() {
  const [stats, setStats] = useState<StatsState>({
    tokenOffchain: 0,
    completedMissions: 0,
    activeMissionsCount: 0,
    levelText: 'Level 1',
    xp: 0,
  });

  const [missions, setMissions] = useState<MissionCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userName, setUserName] = useState('Relawan');

  // ==== WALLET & ONCHAIN BALANCE ====
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [onchainBalance, setOnchainBalance] = useState<number | null>(null);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [errorBalance, setErrorBalance] = useState<string | null>(null);

  // --- Load dashboard + wallet dari localStorage ---
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const storedUser = typeof window !== 'undefined' ? localStorage.getItem('currentUser') : null;
        const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

        if (!storedUser || !token) {
          setError('Sesi berakhir. Silakan login kembali sebagai relawan.');
          return;
        }

        const userObj = JSON.parse(storedUser) as {
          id: number;
          name?: string;
          wallet_address?: string | null;
        };
        const userId = userObj.id;

        setUserName(userObj.name || 'Relawan');
        setWalletAddress(userObj.wallet_address || null);

        const res = await fetch(`${API_BASE}/api/relawan/${userId}/dashboard`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Gagal mengambil data dashboard (status ${res.status})`);
        }

        const result: DashboardResponse = await res.json();

        // ====== MAPPING STATS (OFFCHAIN) ======
        setStats({
          tokenOffchain: Number(result.total_reward_ttk) || 0,
          completedMissions: result.missions_done || 0,
          activeMissionsCount: result.missions_active || 0,
          levelText: `Level ${result.level ?? 1}`,
          xp: result.xp || 0,
        });

        // ====== MAPPING MISSIONS ======
        const rawMissions = result.missions || [];
        const formatted: MissionCard[] = rawMissions.map((m, idx) => ({
          id: m.id,
          title: m.title || 'Proyek Tanpa Judul',
          org: m.organization_name || 'Organisasi Lingkungan',
          location: m.location || 'Indonesia',
          status: m.status,
          hours: m.hours ?? 0,
          icon: ICONS[idx % ICONS.length],
          color: BG_COLORS[idx % BG_COLORS.length],
        }));

        setMissions(formatted);
      } catch (err: any) {
        console.error('Error fetching dashboard relawan:', err);
        setError(err.message || 'Terjadi kesalahan saat memuat dashboard.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // --- Ambil saldo on-chain kalau wallet ada ---
  useEffect(() => {
    const fetchOnchainBalance = async () => {
      if (!walletAddress) {
        setOnchainBalance(null);
        return;
      }

      try {
        setIsLoadingBalance(true);
        setErrorBalance(null);

        const res = await fetch(`${API_BASE}/api/token/balance/${walletAddress}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Gagal mengambil saldo on-chain (status ${res.status})`);
        }

        const data = await res.json();
        const num = Number(data.balance);
        setOnchainBalance(Number.isFinite(num) ? num : 0);
      } catch (err: any) {
        console.error('fetchOnchainBalance error:', err);
        setErrorBalance(err.message || 'Gagal mengambil saldo on-chain.');
      } finally {
        setIsLoadingBalance(false);
      }
    };

    fetchOnchainBalance();
  }, [walletAddress]);

  // nilai yang ditampilkan di kartu Token Reward:
  const displayToken = (() => {
    if (walletAddress && onchainBalance != null) {
      return `${onchainBalance.toLocaleString('id-ID', {
        maximumFractionDigits: 4,
      })} TTK`;
    }
    // fallback: pakai total off-chain
    return `${stats.tokenOffchain.toLocaleString('id-ID')} TTK`;
  })();

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-xl shadow-lg border border-red-200 max-w-md">
          <h3 className="text-xl font-bold text-red-600 mb-2">Error Dashboard</h3>
          <p className="text-gray-600">{error}</p>
          <Link href="/login" className="mt-4 inline-block text-sm text-indigo-600 hover:text-indigo-700">
            Kembali ke Halaman Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <RelawanNavbar />

      {/* HERO + CONNECT WALLET */}
      <div className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 pb-32 pt-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Selamat Datang, {userName}!</h1>
            <p className="text-indigo-100 text-lg">Terima kasih telah berkontribusi tenaga dan waktu untuk bumi yang lebih hijau.</p>
          </div>

          {/* Tombol Connect Wallet di pojok kanan */}
          <div className="mt-4 md:mt-0">
            <ConnectWalletButton />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 -mt-20 pb-16">
        {/* STAT CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          {/* Token Reward */}
          <div className="bg-white rounded-xl p-6 shadow-lg flex flex-col gap-2">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-gray-500 text-xs font-medium uppercase">Token Reward (TTK)</p>
                <h3 className="text-2xl font-bold text-gray-800">{isLoading || isLoadingBalance ? <Loader2 className="animate-spin w-6 h-6 text-indigo-500" /> : displayToken}</h3>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {walletAddress ? (
                <>
                  Saldo di blockchain untuk wallet{' '}
                  <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">
                    {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                  </span>
                  .{errorBalance && <span className="block text-red-500 mt-1 text-xs">{errorBalance}</span>}
                </>
              ) : (
                <>Hubungkan wallet MetaMask untuk melihat saldo on-chain.</>
              )}
            </p>
          </div>

          {/* Misi Selesai */}
          <div className="bg-white rounded-xl p-6 shadow-lg flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
              <Check className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-gray-500 text-xs font-medium uppercase">Misi Selesai</p>
              <h3 className="text-2xl font-bold text-gray-800">{isLoading ? <Loader2 className="animate-spin w-6 h-6 text-indigo-500" /> : `${stats.completedMissions} Misi`}</h3>
            </div>
          </div>

          {/* Misi Aktif */}
          <div className="bg-white rounded-xl p-6 shadow-lg flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
              <Hourglass className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-gray-500 text-xs font-medium uppercase">Misi Aktif</p>
              <h3 className="text-2xl font-bold text-gray-800">{isLoading ? <Loader2 className="animate-spin w-6 h-6 text-indigo-500" /> : `${stats.activeMissionsCount} Proyek`}</h3>
            </div>
          </div>

          {/* Level Relawan */}
          <div className="bg-white rounded-xl p-6 shadow-lg flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-gray-500 text-xs font-medium uppercase">Level Relawan</p>
              <h3 className="text-2xl font-bold text-yellow-500">
                {isLoading ? (
                  <Loader2 className="animate-spin w-6 h-6 text-indigo-500" />
                ) : (
                  <>
                    {stats.levelText} <span className="text-sm text-gray-400">({stats.xp} XP)</span>
                  </>
                )}
              </h3>
            </div>
          </div>
        </div>

        {/* HEADER LIST MISI */}
        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-xl font-bold text-purple-700">Misi yang Kamu Ikuti</h2>
          <Link href="/relawan/misi" className="text-sm font-medium text-purple-600 hover:text-purple-700">
            Lihat Semua
          </Link>
        </div>

        {/* LIST MISI */}
        {isLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-purple-600" />
            <span className="ml-3 text-gray-500 font-medium">Sedang memuat dashboard...</span>
          </div>
        ) : missions.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500">Kamu belum mengikuti misi apapun.</p>
            <Link href="/proyek" className="text-sm text-indigo-600 mt-2 block">
              Cari Proyek untuk Mulai Kontribusi
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-20">
            {missions.map((mission) => (
              <div key={mission.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition border border-gray-100 group relative">
                {/* Badge Status */}
                <div className="absolute top-4 right-4 z-10">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${mission.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'}`}>{mission.status === 'completed' ? 'Selesai' : 'Aktif'}</span>
                </div>

                <div className={`h-40 ${mission.color} bg-opacity-90 relative flex items-center justify-center`}>
                  <div className="text-6xl drop-shadow-lg transform group-hover:scale-110 transition duration-300">{mission.icon}</div>
                </div>

                <div className="p-6">
                  <h3 className="font-bold text-gray-800 text-lg mb-1 line-clamp-1">{mission.title}</h3>
                  <div className="flex items-center text-gray-500 text-sm mb-4">
                    <span className="font-medium mr-2 line-clamp-1 max-w-[50%]">{mission.org}</span>
                    •
                    <MapPin className="w-3 h-3 ml-2 mr-1 shrink-0" />
                    <span className="line-clamp-1">{mission.location}</span>
                  </div>

                  <div className="text-xs text-gray-400 mb-4">Durasi: {mission.hours} Jam</div>

                  <Link href={`/relawan/missions/${mission.id}`} className="block w-full">
                    <button className="w-full py-2.5 rounded-lg bg-green-500 hover:bg-green-600 text-white font-semibold text-sm transition shadow-sm">Lihat Detail</button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
