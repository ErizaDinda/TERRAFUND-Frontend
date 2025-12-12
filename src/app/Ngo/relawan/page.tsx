'use client';

import { useEffect, useState } from 'react';
import NgoNavbar from '@/components/Ngo/NgoNavbar';
import { Users, Clock, UserPlus, Search, Filter, CheckCircle, XCircle, History } from 'lucide-react';

// Bentuk data dari backend (ngoController.getVolunteers)
interface VolunteerFromApi {
  volunteer_id: number; // u.id
  user_project_id: number; // up.id
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  project_name: string;
  hours: number;
  status: string;
  joined_at: string;
  verification_status: string;
}

interface VolunteerCard {
  id: number;
  name: string;
  project: string;
  status: string;
  hours: number;
  joinedAt: string;
  initial: string;
  color: string;
  verificationStatus: string;
}

type ToastState = {
  type: 'success' | 'error';
  message: string;
} | null;

const COLORS = ['bg-emerald-500', 'bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500'];

export default function NgoRelawanPage() {
  const [activeTab, setActiveTab] = useState<'directory' | 'validation' | 'history'>('validation');

  const [volunteers, setVolunteers] = useState<VolunteerCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const getInitial = (name: string) => {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  };

  const formatDateTime = (value: string) => {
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

  useEffect(() => {
    const fetchVolunteers = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
        const userRaw = typeof window !== 'undefined' ? localStorage.getItem('currentUser') : null;

        if (!token || !userRaw) {
          setError('Sesi habis. Silakan login kembali sebagai NGO.');
          return;
        }

        const user = JSON.parse(userRaw);
        const userId = user.id;

        const res = await fetch(`http://localhost:3001/api/ngo/${userId}/relawan`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Gagal mengambil data relawan.');
        }

        const data: VolunteerFromApi[] = await res.json();

        const mapped: VolunteerCard[] = data.map((v, idx) => ({
          id: v.user_project_id,
          name: v.name,
          project: v.project_name || 'Proyek Tidak Diketahui',
          status: v.status || 'unknown',
          hours: v.hours || 0,
          joinedAt: v.joined_at,
          initial: getInitial(v.name),
          color: COLORS[idx % COLORS.length],
          verificationStatus: v.verification_status || 'pending',
        }));

        setVolunteers(mapped);
      } catch (e: any) {
        console.error('Error fetch volunteers:', e);
        setError(e.message || 'Terjadi kesalahan saat memuat relawan.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchVolunteers();
  }, []);

  // ===== DERIVED LISTS =====
  const filteredVolunteers = volunteers.filter((v) => {
    const q = searchQuery.toLowerCase();
    return v.name.toLowerCase().includes(q) || v.project.toLowerCase().includes(q);
  });

  const pendingValidations = volunteers.filter((v) => v.verificationStatus === 'pending');

  // riwayat = completed + sudah diverifikasi / ditolak
  const historyVolunteers = volunteers.filter((v) => v.status === 'completed' && (v.verificationStatus === 'verified' || v.verificationStatus === 'rejected'));

  const totalVolunteers = volunteers.length;

  // total jam kontribusi dihitung dari yang sudah VERIFIED saja
  const totalHours = historyVolunteers.filter((v) => v.verificationStatus === 'verified').reduce((acc, v) => acc + (v.hours || 0), 0);

  // ===== ACTIONS =====

  const handleReject = async (userProjectId: number) => {
    const token = localStorage.getItem('authToken');
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

    if (!token || !currentUser.id) {
      showToast('Sesi tidak valid.', 'error');
      return;
    }

    try {
      setUpdatingId(userProjectId);

      const res = await fetch(`http://localhost:3001/api/ngo/${currentUser.id}/relawan/${userProjectId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          verification_status: 'rejected',
          status: 'completed',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.message || 'Gagal menolak relawan.', 'error');
        return;
      }

      setVolunteers((prev) => prev.map((v) => (v.id === userProjectId ? { ...v, status: 'completed', verificationStatus: 'rejected' } : v)));

      showToast('Relawan dikembalikan ke status aktif.');
    } catch (err) {
      console.error(err);
      showToast('Terjadi kesalahan saat menolak relawan.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleApprove = async (userProjectId: number) => {
    const token = localStorage.getItem('authToken');
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

    if (!token || !currentUser.id) {
      showToast('Sesi tidak valid.', 'error');
      return;
    }

    try {
      setUpdatingId(userProjectId);

      const res = await fetch(`http://localhost:3001/api/ngo/${currentUser.id}/relawan/${userProjectId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          verification_status: 'verified',
          status: 'completed',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.message || 'Gagal approve relawan.', 'error');
        return;
      }

      setVolunteers((prev) => prev.map((v) => (v.id === userProjectId ? { ...v, status: 'completed', verificationStatus: 'verified' } : v)));

      showToast('Relawan berhasil di-approve!');
    } catch (err) {
      console.error(err);
      showToast('Terjadi kesalahan saat approve relawan.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <main className="w-full pb-24 bg-gray-50 min-h-screen">
      <NgoNavbar />

      {/* HEADER */}
      <section className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-12 text-white shadow-lg">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold">Manajemen Relawan</h2>
            <p className="text-white/90 mt-2">Pantau profil, kinerja, dan validasi misi pahlawan lingkungan Anda.</p>
          </div>
          <button className="mt-4 md:mt-0 bg-white/20 backdrop-blur-sm border border-white/30 text-white px-5 py-2 rounded-full text-sm font-semibold hover:bg-white hover:text-indigo-600 transition">Unduh Laporan CSV</button>
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-6xl mx-auto px-6 -mt-8 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-blue-100 p-3 rounded-full text-blue-600">
              <Users size={24} />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Total Relawan</p>
              <h3 className="text-2xl font-bold">{isLoading ? '...' : `${totalVolunteers} Orang`}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-purple-100 p-3 rounded-full text-purple-600">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Total Jam Kontribusi</p>
              <h3 className="text-2xl font-bold">{isLoading ? '...' : `${totalHours} Jam`}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="bg-green-100 p-3 rounded-full text-green-600">
              <UserPlus size={24} />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Relawan Baru</p>
              <h3 className="text-2xl font-bold">+18 Orang</h3>
            </div>
          </div>
        </div>
      </section>

      {/* TABS */}
      <section className="max-w-6xl mx-auto px-6 mb-6">
        <div className="flex gap-4 border-b border-gray-200">
          <button onClick={() => setActiveTab('directory')} className={`pb-3 px-1 text-sm font-semibold transition ${activeTab === 'directory' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}>
            Daftar Semua Relawan
          </button>

          <button
            onClick={() => setActiveTab('validation')}
            className={`pb-3 px-1 text-sm font-semibold transition flex items-center gap-2 ${activeTab === 'validation' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Validasi Misi
            <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{pendingValidations.length}</span>
          </button>

          {/* ✅ TAB BARU: HISTORY */}
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 px-1 text-sm font-semibold transition flex items-center gap-2 ${activeTab === 'history' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Riwayat Relawan
            <span className="bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{historyVolunteers.length}</span>
          </button>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="max-w-6xl mx-auto px-6">
        {/* TAB: VALIDASI MISI */}
        {activeTab === 'validation' && (
          <>
            {isLoading ? (
              <p className="text-gray-500 text-sm">Memuat data relawan untuk validasi...</p>
            ) : error ? (
              <p className="text-red-500 text-sm">{error}</p>
            ) : pendingValidations.length === 0 ? (
              <div className="text-center py-12 text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
                <CheckCircle className="mx-auto mb-3 text-green-400" size={40} />
                <p>Belum ada relawan yang perlu divalidasi.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingValidations.map((item) => (
                  <div key={item.id} className="bg-white rounded-xl p-6 shadow-sm border border-indigo-100 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold text-lg text-gray-800">{item.name}</h4>
                        <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Bergabung: {formatDateTime(item.joinedAt)}</span>
                      </div>
                      <p className="text-gray-600 text-sm">
                        Proyek: <span className="font-semibold text-indigo-600">{item.project}</span>
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        Total Jam Kontribusi: <span className="font-semibold">{item.hours}</span> jam
                      </p>
                      <p className="text-gray-400 text-xs mt-1">
                        Status: <span className={`uppercase font-semibold ${item.status === 'completed' ? 'text-green-600' : item.status === 'active' ? 'text-yellow-600' : 'text-gray-600'}`}>{item.status}</span>
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => handleReject(item.id)}
                        disabled={updatingId === item.id}
                        className={`flex items-center gap-2 px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-semibold transition ${updatingId === item.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-red-50'}`}
                      >
                        <XCircle size={18} />
                        Tolak
                      </button>

                      <button
                        onClick={() => handleApprove(item.id)}
                        disabled={updatingId === item.id}
                        className={`flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold shadow-md transition ${
                          updatingId === item.id ? 'opacity-50 cursor-not-allowed' : 'hover:bg-green-700 hover:shadow-lg'
                        }`}
                      >
                        <CheckCircle size={18} />
                        {updatingId === item.id ? 'Memproses...' : 'Approve & Cairkan Token'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB: DAFTAR RELAWAN */}
        {activeTab === 'directory' && (
          <>
            <div className="flex gap-4 mb-6">
              <div className="flex-1 bg-white border border-gray-200 rounded-lg flex items-center px-4 py-2.5 shadow-sm">
                <Search className="text-gray-400 mr-3" size={20} />
                <input type="text" placeholder="Cari nama atau proyek..." className="w-full outline-none text-sm text-gray-700" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
              <button className="bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm font-semibold text-gray-600 flex items-center gap-2 shadow-sm hover:bg-gray-50">
                <Filter size={18} /> Filter
              </button>
            </div>

            {isLoading ? (
              <p className="text-gray-500 text-sm">Memuat data relawan...</p>
            ) : error ? (
              <p className="text-red-500 text-sm">{error}</p>
            ) : filteredVolunteers.length === 0 ? (
              <p className="text-gray-500 text-sm">Belum ada relawan yang bergabung atau tidak cocok dengan pencarian.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {filteredVolunteers.map((vol) => (
                  <div key={vol.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col items-center text-center hover:shadow-md transition">
                    <div className="w-full flex justify-end mb-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${vol.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : vol.status === 'active' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                        {vol.status.toUpperCase()}
                      </span>
                    </div>
                    <div className={`w-20 h-20 rounded-full ${vol.color} flex items-center justify-center text-white text-2xl font-bold mb-4 shadow-lg`}>{vol.initial}</div>
                    <h3 className="text-lg font-bold text-gray-800">{vol.name}</h3>
                    <p className="text-indigo-600 text-sm font-medium mb-4">Relawan</p>

                    <div className="w-full bg-gray-50 rounded-lg p-3 mb-4 text-left">
                      <p className="text-xs text-gray-400">Proyek Saat Ini</p>
                      <p className="text-sm font-semibold text-gray-700 truncate">{vol.project}</p>
                    </div>

                    <button className="w-full border border-green-600 text-green-600 py-2 rounded-lg text-sm font-semibold hover:bg-green-50 transition">Lihat Profil Lengkap</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* TAB: HISTORY RELAWAN */}
        {activeTab === 'history' && (
          <>
            {isLoading ? (
              <p className="text-gray-500 text-sm">Memuat riwayat relawan...</p>
            ) : error ? (
              <p className="text-red-500 text-sm">{error}</p>
            ) : historyVolunteers.length === 0 ? (
              <div className="text-center py-12 text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
                <History className="mx-auto mb-3 text-gray-300" size={40} />
                <p>Belum ada relawan yang selesai divalidasi.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {historyVolunteers.map((v) => (
                  <div key={v.id} className="bg-white rounded-xl p-6 shadow-sm border border-emerald-100 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    <div>
                      <h4 className="font-bold text-gray-800">{v.name}</h4>
                      <p className="text-sm text-gray-600">
                        Proyek: <span className="font-semibold text-indigo-600">{v.project}</span>
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Jam kontribusi: <span className="font-semibold">{v.hours}</span> jam
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Diselesaikan pada: {formatDateTime(v.joinedAt)}</p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold
    ${v.verificationStatus === 'verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                    >
                      {v.verificationStatus === 'verified' ? (
                        <>
                          <CheckCircle size={14} />
                          Terverifikasi
                        </>
                      ) : (
                        <>
                          <XCircle size={14} />
                          Ditolak
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {toast && <div className={`fixed bottom-6 right-6 px-4 py-3 rounded-xl shadow-lg text-sm text-white ${toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}>{toast.message}</div>}
    </main>
  );
}
