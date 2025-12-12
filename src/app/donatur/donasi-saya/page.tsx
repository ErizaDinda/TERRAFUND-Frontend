'use client';

import { useEffect, useState } from 'react';
import DonaturNavbar from '@/components/donatur/DonaturNavbar';

interface DonationFromApi {
  id: number;
  project_title: string;
  tanggal: string;
  nominal: number;
  status: string;
  blockchain_tx_hash?: string | null;
  ttk_reward?: number | null;
}

interface DonationCard {
  id: number;
  kode: string;
  proyek: string;
  tanggal: string;
  nominal: number;
  // organisasi: string;
  keterangan: string;
  status: string;
  txHash: string | null;
  etherscanUrl: string | null;
  ttkReward: number;
}

const API_DONATUR_BASE_URL = 'http://localhost:3001/api/donatur';
const SEPOLIA_BASE_TX = 'https://sepolia.etherscan.io/tx/';

export default function DonasiSayaPage() {
  const [donasi, setDonasi] = useState<DonationCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatTanggal = (value: string) => {
    const d = new Date(value);
    if (isNaN(d.getTime())) return value;
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const formatRupiah = (nominal: number) => `Rp ${nominal.toLocaleString('id-ID')}`;

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      case 'failed':
      case 'cancel':
      case 'deny':
      case 'expire':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Berhasil Dibayar';
      case 'pending':
        return 'Menunggu Pembayaran';
      case 'failed':
        return 'Gagal';
      case 'cancel':
        return 'Dibatalkan';
      case 'deny':
        return 'Ditolak';
      case 'expire':
        return 'Kedaluwarsa';
      default:
        return status;
    }
  };

  useEffect(() => {
    const fetchDonasi = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
        const currentUserStr = typeof window !== 'undefined' ? localStorage.getItem('currentUser') : null;

        if (!token || !currentUserStr) {
          setError('Sesi habis. Silakan login kembali sebagai donatur.');
          return;
        }

        const currentUser = JSON.parse(currentUserStr);
        const userId = currentUser.id;

        const res = await fetch(`${API_DONATUR_BASE_URL}/${userId}/donasi`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || `Gagal mengambil data donasi (${res.status})`);
        }

        const data: DonationFromApi[] = await res.json();

        const mapped: DonationCard[] = data.map((d) => {
          const txHash = d.blockchain_tx_hash || null;
          const etherscanUrl = txHash ? `${SEPOLIA_BASE_TX}${txHash}` : null;
          const ttkReward = d.ttk_reward != null ? Number(d.ttk_reward) : 0;

          return {
            id: d.id,
            kode: `DN-${String(d.id).padStart(3, '0')}`,
            proyek: d.project_title,
            tanggal: formatTanggal(d.tanggal),
            nominal: d.nominal,
            keterangan: '-',
            status: d.status,
            txHash,
            etherscanUrl,
            ttkReward,
          };
        });

        setDonasi(mapped);
      } catch (err: any) {
        console.error('fetchDonasi error', err);
        setError(err.message || 'Terjadi kesalahan saat memuat donasi.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDonasi();
  }, []);

  return (
    <main className="w-full min-h-screen pb-20 bg-gray-50">
      <DonaturNavbar />

      {/* HEADER UNGU */}
      <section className="w-full bg-gradient-to-r from-purple-600 to-blue-500 text-white py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-semibold">Donasi Saya</h1>
          <p className="text-white/80 mt-2">Riwayat kontribusi kamu untuk berbagai program lingkungan.</p>
        </div>
      </section>

      {/* LIST DONASI */}
      <section className="max-w-6xl mx-auto px-6 -mt-12">
        {isLoading && (
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 text-center">
            <p className="text-gray-600 text-sm">Memuat riwayat donasi...</p>
          </div>
        )}

        {error && !isLoading && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-sm mb-4">
            <p className="font-bold">Error!</p>
            <p>{error}</p>
          </div>
        )}

        {!isLoading && !error && donasi.length === 0 && (
          <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 text-center">
            <p className="text-gray-600 text-sm">Kamu belum memiliki riwayat donasi.</p>
          </div>
        )}

        {!isLoading && !error && donasi.length > 0 && (
          <div className="space-y-6">
            {donasi.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-200 border border-slate-100 hover:border-purple-200/70 hover:-translate-y-0.5">
                {/* Header */}
                <div className="p-5 border-b border-slate-100 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold bg-gradient-to-r from-purple-100 to-indigo-100 text-purple-700 px-3 py-1 rounded-full border border-purple-200/60">{d.kode}</span>
                    <span className="text-[11px] text-slate-400">
                      Diajukan pada <span className="font-medium text-slate-600">{d.tanggal}</span>
                    </span>
                  </div>

                  <span className="text-[11px] text-slate-400 md:text-right">
                    ID Donasi: <span className="font-mono text-[11px] text-slate-500">{d.id}</span>
                  </span>
                </div>

                <div className="p-5 pt-4 space-y-4">
                  <div>
                    <h3 className="text-base md:text-lg font-semibold text-slate-800 leading-snug">{d.proyek}</h3>
                    <p className="text-xs text-slate-400 mt-1">Terima kasih sudah berkontribusi dalam proyek ini 🙏</p>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${getStatusStyle(d.status)}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {getStatusLabel(d.status)}
                      </span>

                      <span className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-200">
                        <span className="text-[13px]">💰</span>
                        <span>{formatRupiah(d.nominal)}</span>
                      </span>
                    </div>

                    <div className="flex flex-col items-start md:items-end gap-1.5 text-xs">
                      {d.status === 'paid' && (
                        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-50 via-yellow-50 to-white border border-amber-200 shadow-[0_8px_20px_rgba(251,191,36,0.15)]">
                          <span className="h-7 w-7 rounded-full bg-yellow-400 flex items-center justify-center text-white text-sm shadow-sm">🪙</span>
                          <div className="leading-tight text-slate-700">
                            <p className="font-semibold text-[13px]">
                              +{d.ttkReward} <span className="tracking-wide">TTK</span>
                            </p>
                            <p className="text-[11px] text-slate-500">Reward token dari donasi ini</p>
                          </div>
                        </div>
                      )}

                      {d.status === 'paid' && d.etherscanUrl && (
                        <a href={d.etherscanUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-800 hover:underline mt-1">
                          <span className="text-xs">🔗</span>
                          <span>Lihat transaksi di Sepolia Etherscan</span>
                        </a>
                      )}

                      {d.status === 'paid' && !d.etherscanUrl && <p className="text-[11px] text-slate-400 mt-1">Transaksi blockchain belum tercatat (tidak ada tx hash).</p>}

                      {d.status !== 'paid' && <p className="text-[11px] text-slate-400 mt-1">Reward token akan dihitung setelah pembayaran berhasil.</p>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
