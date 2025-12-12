'use client';

import { useEffect, useState } from 'react';
import RelawanNavbar from '@/components/Relawan/RelawanNavbar';
import { Loader2, Coins, CheckCircle, XCircle, Clock } from 'lucide-react';

interface WalletTx {
  id: number;
  tx_code: string;
  tx_type: string;
  amount: number;
  description: string;
  status: 'pending' | 'paid' | 'failed' | string;
  tx_hash: string | null;
  created_at: string;
  project_id?: number | null;
  project_title?: string | null;
}

interface WalletSummary {
  total_ttk: number;
  transactions: WalletTx[];
}

const formatDateTime = (value: string) => {
  const d = new Date(value);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function RiwayatTransaksiRelawan() {
  const [data, setData] = useState<WalletSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const token = localStorage.getItem('authToken');
        const userRaw = localStorage.getItem('currentUser');

        if (!token || !userRaw) {
          setError('Sesi habis. Silakan login ulang sebagai relawan.');
          return;
        }

        const user = JSON.parse(userRaw);
        const userId = user.id;

        const res = await fetch(`http://localhost:3001/api/relawan/${userId}/wallet-history`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Gagal mengambil riwayat transaksi.');
        }

        const json: WalletSummary = await res.json();
        setData(json);
      } catch (e: any) {
        console.error(e);
        setError(e.message || 'Terjadi kesalahan saat memuat riwayat.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 font-sans">
      <RelawanNavbar />

      {/* HEADER */}
      <section className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-12 text-white shadow-lg">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-1">Riwayat Token Relawan</h1>
          <p className="text-indigo-100">Cek semua reward TTK dari misi yang sudah kamu kerjakan.</p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 -mt-12 pb-16">
        {/* SUMMARY CARD */}
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 mb-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
            <Coins className="w-6 h-6 text-yellow-600" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase">Total Token Reward Diterima</p>
            <h2 className="text-2xl font-bold text-gray-800">{isLoading || !data ? <Loader2 className="inline-block w-6 h-6 animate-spin text-indigo-500" /> : `${data.total_ttk} TTK`}</h2>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin mr-3 text-indigo-500" />
            Memuat riwayat transaksi...
          </div>
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-xl p-6 text-center text-red-600">{error}</div>
        ) : !data || data.transactions.length === 0 ? (
          <div className="bg-white border border-dashed border-gray-300 rounded-xl p-10 text-center text-gray-400">Belum ada transaksi token untuk akun relawan ini.</div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800">Riwayat Transaksi</h3>
              <span className="text-xs text-gray-400">Total {data.transactions.length} transaksi</span>
            </div>

            <div className="divide-y divide-gray-100">
              {data.transactions.map((tx) => {
                const isPaid = tx.status === 'paid';
                const isPending = tx.status === 'pending';

                const etherscanUrl = tx.tx_hash ? `https://sepolia.etherscan.io/tx/${tx.tx_hash}` : null;

                return (
                  <div
                    key={tx.id}
                    className="
    group relative px-6 py-4
    flex items-start justify-between gap-4
    border-b border-slate-100 last:border-b-0
    bg-white/80
    hover:bg-indigo-50/40 hover:-translate-y-[1px]
    transition-all duration-200
  "
                  >
                    {/* Left side: info */}
                    <div className="space-y-1">
                      {tx.project_title && (
                        <h3 className="text-[13px] font-semibold text-indigo-600 flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                          <span className="truncate">
                            Proyek: <span className="font-bold">{tx.project_title}</span>
                          </span>
                        </h3>
                      )}

                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] uppercase tracking-wide">{tx.tx_type}</span>
                      </p>

                      <p className="text-[11px] text-slate-400">
                        {formatDateTime(tx.created_at)} · <span className="font-mono text-[11px] text-slate-500">Kode: {tx.tx_code}</span>
                      </p>

                      {etherscanUrl && (
                        <a
                          href={etherscanUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="
          inline-flex items-center gap-1
          text-[11px] text-blue-600 mt-1
          hover:text-blue-800 hover:underline
          break-all
        "
                        >
                          <span className="text-xs">🔗</span>
                          <span>Lihat di Etherscan</span>
                        </a>
                      )}
                    </div>

                    {/* Right side: token pill di atas, status di bawah */}
                    <div className="flex flex-col items-end gap-2 text-right">
                      {/* TOKEN PILL */}
                      <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-white px-3 py-2 shadow-[0_8px_20px_rgba(251,191,36,0.08)]">
                        <div className="bg-amber-100 p-1.5 rounded-full text-amber-600">
                          <Coins className="w-3.5 h-3.5" />
                        </div>
                        <div className="leading-tight text-right">
                          <p className="text-xs font-semibold text-amber-800">
                            +{tx.amount} <span className="text-[10px] opacity-80 tracking-wide">TTK</span>
                          </p>
                          <p className="text-[10px] text-amber-700/80">Token masuk ke wallet kamu</p>
                        </div>
                      </div>

                      {/* STATUS BADGE */}
                      <span
                        className={`
        inline-flex items-center gap-1
        px-2.5 py-0.5 rounded-full text-[11px] font-semibold border
        ${isPaid ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : isPending ? 'bg-amber-50 text-amber-700 border-amber-100' : 'bg-rose-50 text-rose-700 border-rose-100'}
      `}
                      >
                        {isPaid ? (
                          <>
                            <CheckCircle className="w-3 h-3" />
                            <span>Paid</span>
                          </>
                        ) : isPending ? (
                          <>
                            <Clock className="w-3 h-3" />
                            <span>Pending</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3" />
                            <span className="capitalize">{tx.status}</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
