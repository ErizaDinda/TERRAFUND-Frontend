'use client';

import { useEffect, useState } from 'react';
import NgoNavbar from '@/components/Ngo/NgoNavbar';
import { Wallet, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';

interface PayoutItem {
  id: number;
  project_id: number;
  project_title: string;
  amount: number;
  net_amount?: number | null;
  platform_fee?: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  note: string | null;
  admin_note: string | null;
  created_at: string;
  processed_at: string | null;
}

const formatRupiah = (num: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num || 0);

const formatDateTime = (value: string | null) => {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getDisplayAmount = (item: PayoutItem) => {
  if((item.status === 'approved' || item.status === 'paid') && item.net_amount != null) {
    return item.net_amount;
  }
  
  return item.amount;
}

export default function NgoTransaksiPage() {
  const [items, setItems] = useState<PayoutItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const token = localStorage.getItem('authToken');
        const userRaw = localStorage.getItem('currentUser');

        if (!token || !userRaw) {
          setError('Sesi habis. Silakan login kembali sebagai NGO.');
          return;
        }

        const user = JSON.parse(userRaw);
        const userId = user.id;

        const res = await fetch(`http://localhost:3001/api/ngo/${userId}/payouts`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Gagal mengambil riwayat payout.');
        }

        const data: PayoutItem[] = await res.json();
        // optional: urutkan paid duluan
        data.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

        setItems(data);
      } catch (e: any) {
        console.error(e);
        setError(e.message || 'Terjadi kesalahan saat memuat data.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const getStatusBadge = (status: PayoutItem['status']) => {
    if (status === 'paid') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
          <CheckCircle size={14} /> Dana Telah Cair
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold">
          <XCircle size={14} /> Ditolak
        </span>
      );
    }
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
          <Clock size={14} /> Disetujui (proses transfer)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-50 text-yellow-700 text-xs font-bold">
        <AlertCircle size={14} /> Menunggu Validasi Admin
      </span>
    );
  };

  return (
    <main className="w-full min-h-screen bg-gray-50 pb-24">
      <NgoNavbar />

      {/* HEADER */}
      <section className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-12 text-white shadow-lg">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Riwayat Transaksi Dana</h1>
            <p className="text-indigo-100 mt-2">Lihat riwayat pencairan dana dari setiap proyek yang Anda jalankan.</p>
          </div>
        </div>
      </section>

      {/* LIST */}
      <section className="max-w-6xl mx-auto px-6 -mt-10">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
          {isLoading ? (
            <p className="text-gray-500 text-sm">Memuat riwayat transaksi...</p>
          ) : error ? (
            <p className="text-red-500 text-sm">{error}</p>
          ) : items.length === 0 ? (
            <div className="text-center py-10 text-gray-400">Belum ada permintaan pencairan dana.</div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b last:border-b-0 pb-4 last:pb-0">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                      <Wallet size={20} />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Proyek:
                        <span className="font-semibold text-gray-800 ml-1">{item.project_title}</span>
                      </p>
                      <p className="text-lg font-bold text-gray-900">{formatRupiah(getDisplayAmount(item))}</p>
                      {item.platform_fee != null && (
                        <p className='text-xs text-gray-400 mt-1'>
                          Potongan platform: {formatRupiah(item.platform_fee)} (10%)
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        Diajukan: {formatDateTime(item.created_at)} {item.processed_at && <>• Diproses: {formatDateTime(item.processed_at)}</>}
                      </p>
                      {item.admin_note && (
                        <p className="text-xs text-gray-500 mt-1">
                          Catatan admin: <span className="italic">{item.admin_note}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start md:items-end gap-2">{getStatusBadge(item.status)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
