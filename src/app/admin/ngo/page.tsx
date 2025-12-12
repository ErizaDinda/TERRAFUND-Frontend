'use client';

import { useState, useEffect } from 'react';
import AdminNavbar from '@/components/Admin/AdminNavbar';
import { CheckCircle, XCircle, Search, HandCoins, FileText, Building2, AlertCircle, X, Coins, AlertTriangle, ShieldCheck, Wallet, Loader2, Clock } from 'lucide-react';

type PayoutStatus = 'pending' | 'approved' | 'rejected' | 'paid';

interface ProposalItem {
  id: number;
  name: string;
  ngo: string;
  target: number;
  status: string;
  date: string;
  tokenReward: number;
  rejectReason: string;
  netPayout?: number;
  platformFee?: number;
}

interface WithdrawalItem {
  id: number;
  name: string;
  ngo: string;
  amount: number;
  milestone: string;
  status: PayoutStatus;
  date: string;
  rejectReason: string;
}

interface FeeSummary {
  totalPlatformFee: number;
  totalGross: number;
  totalNet: number;
  totalPaidDonations: number;
}

interface ProjectHistoryItem {
  id: number;
  name: string;
  ngo: string;
  target: number;
  status: string;
  date: string;
  tokenReward: number;
  totalNet: number;
  totalFee: number;
}

// ==== PAGE COMPONENT ====

export default function KelolaProyekPage() {
  // TAB STATE
  const [activeTab, setActiveTab] = useState<'proposals' | 'withdrawals' | 'history'>('proposals');

  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [isLoadingProposals, setIsLoadingProposals] = useState(true);

  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);

  const [historyProjects, setHistoryProjects] = useState<ProposalItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const [feeSummary, setFeeSummary] = useState<FeeSummary | null>(null);
  const [isLoadingFees, setIsLoadingFees] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<string | null>(null); // approve_proyek, reject_proyek, reject_wd
  const [selectedItem, setSelectedItem] = useState<ProposalItem | WithdrawalItem | null>(null);

  // AUTH TOKEN
  const [token, setToken] = useState('');

  // Input modal
  const [tokenInput, setTokenInput] = useState('');
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // === AMBIL TOKEN DARI LOCALSTORAGE ===
  useEffect(() => {
    const savedToken = localStorage.getItem('authToken');
    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  // === FETCH PROPOSALS (PROJECT PENDING) ===
  useEffect(() => {
    if (!token) return;

    const fetchProposals = async () => {
      try {
        setIsLoadingProposals(true);
        const response = await fetch('http://localhost:3001/api/admin/projects/pending', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          console.error('Gagal mengambil data proposal', response.status);
          return;
        }

        const result = await response.json(); // { success, data: [...] }

        const formattedProposals: ProposalItem[] = result.data.map((item: any) => ({
          id: item.id,
          name: item.title,
          ngo: item.organization_name,
          target: item.target_amount,
          status: item.status, // 'submitted'
          date: item.created_at ? new Date(item.created_at).toLocaleDateString('id-ID') : 'Baru saja',
          tokenReward: item.token_reward ?? 0,
          netPayout: item.total_payout_net ?? 0,
          platformFee: item.total_platform_fee ?? 0,
          rejectReason: '',
        }));

        setProposals(formattedProposals);
      } catch (error) {
        console.error('Error fetching proposals:', error);
      } finally {
        setIsLoadingProposals(false);
      }
    };

    fetchProposals();
  }, [token]);

  // === FETCH PAYOUT REQUESTS (LPJ NGO) ===
  useEffect(() => {
    if (!token) return;

    const fetchWithdrawals = async () => {
      try {
        const response = await fetch('http://localhost:3001/api/admin/payouts?status=pending', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          console.error('Gagal mengambil data payout', response.status);
          return;
        }

        const result = await response.json(); // { success, data: [...] }

        const formatted: WithdrawalItem[] = result.data.map((item: any) => ({
          id: item.id,
          name: item.project_title,
          ngo: item.organization_name,
          amount: Number(item.amount || 0),
          milestone: item.note || 'LPJ belum diisi',
          status: item.status as PayoutStatus, // 'pending'
          date: item.created_at ? new Date(item.created_at).toLocaleString('id-ID') : 'Baru saja',
          rejectReason: item.admin_note || '',
        }));

        setWithdrawals(formatted);
      } catch (error) {
        console.error('Error fetching payouts:', error);
      }
    };

    fetchWithdrawals();
  }, [token]);

  useEffect(() => {
    if (!token) return;

    const fetchHistory = async () => {
      try {
        const res = await fetch('http://localhost:3001/api/admin/projects/history', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          console.error('Gagal mengambil riwayat proyek', res.status);
          return;
        }

        const result = await res.json();

        const formatted: ProposalItem[] = result.data.map((item: any) => ({
          id: item.id,
          name: item.title,
          ngo: item.organization_name,
          target: item.target_amount,
          status: item.status, // published / rejected
          date: item.updated_at ? new Date(item.updated_at).toLocaleDateString('id-ID') : 'Baru saja',
          tokenReward: item.token_reward ?? 0,
          rejectReason: '',
          netPayout: item.total_payout_net ?? 0,
          platformFee: item.total_platform_fee ?? 0,
        }));

        setHistoryProjects(formatted);
      } catch (err) {
        console.error('Error fetching project history:', err);
      }
    };

    fetchHistory();
  }, [token]);

  // === FETCH ADMIN FEE SUMMARY ===
  useEffect(() => {
    if (!token) return;

    const fetchFees = async () => {
      try {
        setIsLoadingFees(true);
        const res = await fetch('http://localhost:3001/api/admin/fees/summary', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          console.error('Gagal mengambil fee summary', res.status);
          return;
        }

        const result = await res.json(); // { success, data: {...} }

        const d = result.data || {};
        setFeeSummary({
          totalPlatformFee: Number(d.total_platform_fee || 0),
          totalGross: Number(d.total_gross || 0),
          totalNet: Number(d.total_net || 0),
          totalPaidDonations: Number(d.total_paid_donations || 0),
        });
      } catch (err) {
        console.error('Error fetching fee summary:', err);
      } finally {
        setIsLoadingFees(false);
      }
    };

    fetchFees();
  }, [token]);

  // ==== ACTIONS ====

  const handleDirectApproveWD = async (id: number) => {
    // update UI optimistically
    setWithdrawals((prev) => prev.map((w) => (w.id === id ? { ...w, status: 'paid' } : w)));

    try {
      await fetch(`http://localhost:3001/api/admin/payouts/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'approve' }),
      });
    } catch (err) {
      console.error('Gagal approve payout:', err);
    }
  };

  // Buka modal
  const openModal = (type: string, item: ProposalItem | WithdrawalItem) => {
    setSelectedItem(item);
    setModalType(type);
    setTokenInput('');
    setRejectReasonInput('');
    setIsModalOpen(true);
  };

  // Submit modal
  const handleSubmitModal = async () => {
    if (!selectedItem) return;

    // 1. APPROVE PROYEK (set token reward)
    if (modalType === 'approve_proyek') {
      if (!tokenInput || parseInt(tokenInput) <= 0) {
        alert('Token harus diisi!');
        return;
      }

      const tokenReward = parseInt(tokenInput, 10);

      // Update UI lokal (status -> published, bukan approved)
      setProposals((prev) => prev.map((p) => (p.id === (selectedItem as ProposalItem).id ? { ...p, status: 'published', tokenReward } : p)));

      // Kirim ke backend
      try {
        const res = await fetch(`http://localhost:3001/api/admin/projects/${(selectedItem as ProposalItem).id}/verify`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: 'approve',
            token_reward: tokenReward,
          }),
        });
        const data = await res.json();
        console.log('SUCCESS APPROVE:', data);
      } catch (err) {
        console.error('ERROR approve proyek:', err);
      }
    }
    // 2. REJECT PROYEK
    else if (modalType === 'reject_proyek') {
      if (!rejectReasonInput.trim()) {
        alert('Alasan wajib diisi!');
        return;
      }

      // UI
      setProposals((prev) => prev.map((p) => (p.id === (selectedItem as ProposalItem).id ? { ...p, status: 'rejected', rejectReason: rejectReasonInput } : p)));

      // Backend
      try {
        const res = await fetch(`http://localhost:3001/api/admin/projects/${(selectedItem as ProposalItem).id}/verify`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: 'reject',
          }),
        });
        const data = await res.json();
        console.log('SUCCESS REJECT:', data);
      } catch (err) {
        console.error('ERROR reject proyek:', err);
      }
    }
    // 3. REJECT WITHDRAWAL (payout)
    else if (modalType === 'reject_wd') {
      if (!rejectReasonInput.trim()) {
        alert('Alasan wajib diisi!');
        return;
      }

      // UI
      setWithdrawals((prev) => prev.map((w) => (w.id === (selectedItem as WithdrawalItem).id ? { ...w, status: 'rejected', rejectReason: rejectReasonInput } : w)));

      // Backend
      try {
        await fetch(`http://localhost:3001/api/admin/payouts/${(selectedItem as WithdrawalItem).id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: 'reject',
            admin_note: rejectReasonInput,
          }),
        });
      } catch (err) {
        console.error('ERROR reject payout:', err);
      }
    }

    closeModal();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTimeout(() => {
      setSelectedItem(null);
      setModalType(null);
    }, 200);
  };

  // Format Rupiah
  const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(num);

  const prettyStatus = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'submitted') return 'Submitted';
    if (s === 'published') return 'Published';
    if (s === 'rejected') return 'Ditolak';
    if (s === 'funded') return 'Funded';
    if (s === 'payout_pending') return 'Menunggu Payout';
    if (s === 'payout_approved') return 'Payout Disetujui';
    if (s === 'payout_paid') return 'Payout Cair';
    return status;
  };

  return (
    <main className="w-full pb-24 bg-gray-50 min-h-screen font-sans relative">
      <AdminNavbar />

      <section className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-16 pb-28 text-white shadow-lg">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h2 className="text-3xl font-bold">Kelola Proyek</h2>
            <p className="text-indigo-100 mt-2">Validasi proposal proyek baru, pantau riwayat, dan setujui pencairan dana NGO.</p>
            {feeSummary && (
              <div className="mt-3 inline-flex items-center gap-2 bg-white/10 border border-white/20 px-4 py-2 rounded-full text-sm">
                <HandCoins size={16} className="text-amber-200" />
                <span className="text-amber-50">
                  Total admin fee terkumpul: <span className="font-semibold">{formatRupiah(feeSummary.totalPlatformFee)}</span>
                  {feeSummary.totalPaidDonations > 0 && <span className="ml-2 text-xs text-amber-100/80">({feeSummary.totalPaidDonations} donasi paid)</span>}
                </span>
              </div>
            )}

            {!feeSummary && isLoadingFees && <p className="mt-3 text-xs text-indigo-100/80">Menghitung admin fee...</p>}
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Cari nama proyek..." className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-gray-700 outline-none shadow-lg focus:ring-2 focus:ring-green-400 transition" />
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="max-w-6xl mx-auto px-6 -mt-20">
        {/* TABS */}
        <div className="bg-white rounded-xl p-2 shadow-sm border border-gray-100 mb-6 flex gap-2">
          <button
            onClick={() => setActiveTab('proposals')}
            className={`flex-1 py-3 text-sm font-bold rounded-lg transition flex items-center justify-center gap-2 ${activeTab === 'proposals' ? 'bg-indigo-50 text-[#6A6AFB] border border-indigo-100' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            Approval Proyek Baru
            <span className="bg-[#6A6AFB] text-white text-xs py-0.5 px-2 rounded-full">{isLoadingProposals ? '...' : proposals.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('withdrawals')}
            className={`flex-1 py-3 text-sm font-bold rounded-lg transition flex items-center justify-center gap-2 ${activeTab === 'withdrawals' ? 'bg-orange-50 text-orange-600 border border-orange-100' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            Validasi Pencairan (LPJ)
            <span className="bg-orange-500 text-white text-xs py-0.5 px-2 rounded-full">{withdrawals.filter((w) => w.status === 'pending').length}</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 text-sm font-bold rounded-lg transition flex items-center justify-center gap-2 ${activeTab === 'history' ? 'bg-green-50 text-green-600 border border-green-100' : 'text-gray-500 hover:bg-gray-50'}`}
          >
            Riwayat Proyek
            <span className="bg-green-500 text-white text-xs py-0.5 px-2 rounded-full">{historyProjects.length}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeTab === 'proposals' &&
            (isLoadingProposals ? (
              <div className="col-span-full flex justify-center py-20">
                <Loader2 className="animate-spin text-indigo-600 w-10 h-10" />
              </div>
            ) : proposals.length === 0 ? (
              <div className="col-span-full text-center py-20 text-gray-500">Tidak ada proposal proyek baru.</div>
            ) : (
              proposals.map((p) => {
                const status = (p.status || '').toLowerCase();

                let cardStyle = 'border-gray-100 hover:shadow-lg';
                let iconBg = 'bg-indigo-50 text-[#6A6AFB]';

                if (status === 'published' || status === 'aktif') {
                  cardStyle = 'border-green-200 bg-green-50/30';
                  iconBg = 'bg-green-100 text-green-600';
                } else if (status === 'rejected') {
                  cardStyle = 'border-red-200 bg-red-50/30 opacity-80';
                  iconBg = 'bg-red-100 text-red-600';
                }

                return (
                  <div key={p.id} className={`bg-white rounded-2xl shadow-sm border p-6 transition duration-300 group ${cardStyle}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-3 rounded-xl ${iconBg}`}>
                        <Building2 size={24} />
                      </div>
                      {(status === 'submitted' || status === 'pending') && <span className="bg-yellow-100 text-yellow-700 text-xs font-bold px-3 py-1 rounded-full border border-yellow-200 animate-pulse">Submitted</span>}
                      {(status === 'published' || status === 'aktif') && (
                        <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-green-200">
                          <CheckCircle size={12} /> Published
                        </span>
                      )}
                      {status === 'rejected' && (
                        <span className="bg-red-100 text-red-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-red-200">
                          <XCircle size={12} /> Ditolak
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 mb-1 line-clamp-1" title={p.name}>
                      {p.name}
                    </h3>
                    <p className="text-xs text-gray-400 mb-3">Oleh: {p.ngo}</p>
                    <p className="text-sm text-gray-600">
                      Target: <span className="font-bold text-gray-800">{formatRupiah(p.target)}</span>
                    </p>

                    {status === 'published' && (
                      <div className="mt-3 bg-white p-2 rounded-lg border border-green-200 flex items-center gap-2 shadow-sm">
                        <div className="bg-yellow-100 p-1.5 rounded-full text-yellow-600">
                          <Coins size={14} />
                        </div>
                        <p className="text-xs text-green-800 font-bold">{p.tokenReward} Token Reward / unit</p>
                      </div>
                    )}

                    {status === 'rejected' && (
                      <div className="mt-3 bg-white p-2 rounded-lg border border-red-200 shadow-sm">
                        <p className="text-[10px] text-red-500 font-bold mb-1">ALASAN DITOLAK:</p>
                        <p className="text-xs text-gray-600 italic">"{p.rejectReason || 'Tidak ada alasan'}"</p>
                      </div>
                    )}

                    <div className="mt-6 pt-4 border-t border-gray-100 flex gap-3">
                      {status === 'submitted' || status === 'pending' ? (
                        <>
                          <button
                            onClick={() => openModal('approve_proyek', p)}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl text-sm font-semibold transition shadow-md hover:shadow-lg transform active:scale-95"
                          >
                            Terima
                          </button>
                          <button onClick={() => openModal('reject_proyek', p)} className="flex-1 bg-white border border-red-200 text-red-600 hover:bg-red-50 py-2.5 rounded-xl text-sm font-semibold transition">
                            Tolak
                          </button>
                        </>
                      ) : (
                        <button disabled className="w-full bg-gray-100 text-gray-400 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-not-allowed">
                          {status === 'published' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                          Selesai
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ))}

          {/* TAB 2: WITHDRAWALS */}
          {activeTab === 'withdrawals' &&
            (withdrawals.length === 0 ? (
              <div className="col-span-full text-center py-20 text-gray-500">Belum ada pengajuan pencairan dana.</div>
            ) : (
              withdrawals.map((w) => {
                const status = w.status;

                let wdStyle = 'border-orange-100 hover:shadow-lg';
                let wdIconBg = 'bg-orange-50 text-orange-600';

                if (status === 'paid') {
                  wdStyle = 'border-blue-200 bg-blue-50/30';
                  wdIconBg = 'bg-blue-100 text-blue-600';
                } else if (status === 'rejected') {
                  wdStyle = 'border-red-200 bg-red-50/30 opacity-80';
                  wdIconBg = 'bg-red-100 text-red-600';
                }

                return (
                  <div key={w.id} className={`bg-white rounded-2xl shadow-sm border p-6 transition duration-300 group ${wdStyle}`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-3 rounded-xl ${wdIconBg}`}>
                        <HandCoins size={24} />
                      </div>
                      {status === 'pending' && (
                        <span className="bg-orange-100 text-orange-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-orange-200">
                          <AlertCircle size={12} /> Butuh Validasi
                        </span>
                      )}
                      {status === 'paid' && (
                        <span className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-blue-200">
                          <CheckCircle size={12} /> Dicairkan
                        </span>
                      )}
                      {status === 'rejected' && (
                        <span className="bg-red-100 text-red-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-red-200">
                          <XCircle size={12} /> Ditolak
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-gray-800 mb-1">{w.name}</h3>
                    <p className="text-xs text-gray-400 mb-3">Oleh: {w.ngo}</p>

                    <div className="bg-white/60 rounded-lg p-3 border border-gray-100 mb-2 shadow-sm">
                      <p className="text-xs text-gray-500">Nilai Pencairan:</p>
                      <p className={`font-bold text-lg ${status === 'rejected' ? 'text-gray-500 line-through' : 'text-gray-800'}`}>{formatRupiah(w.amount)}</p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        Keperluan: <span className="text-gray-600">{w.milestone}</span>
                      </p>
                    </div>

                    {status === 'rejected' && (
                      <div className="mt-3 bg-white p-2 rounded-lg border border-red-200 shadow-sm">
                        <p className="text-[10px] text-red-500 font-bold mb-1">ALASAN DITOLAK:</p>
                        <p className="text-xs text-gray-600 italic">"{w.rejectReason}"</p>
                      </div>
                    )}

                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col gap-2">
                      <button className="w-full text-indigo-600 text-xs font-bold flex items-center justify-center gap-1 hover:underline py-1">
                        <FileText size={14} /> Lihat Dokumen LPJ
                      </button>

                      {status === 'pending' ? (
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => handleDirectApproveWD(w.id)}
                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:shadow-indigo-200 text-white py-2.5 rounded-xl text-sm font-semibold transition shadow-md flex items-center justify-center gap-2 transform active:scale-95"
                          >
                            <Wallet size={16} /> Cairkan
                          </button>

                          <button onClick={() => openModal('reject_wd', w)} className="px-4 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-sm font-semibold transition">
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <button disabled className="w-full bg-gray-100 text-gray-400 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-not-allowed mt-1">
                          {status === 'paid' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                          {status === 'paid' ? 'Dana Telah Cair' : 'Permintaan Ditolak'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            ))}

          {activeTab === 'history' &&
            (isLoadingHistory ? (
              <div className="col-span-full flex justify-center py-20">
                <Loader2 className="w-10 h-10 animate-spin text-green-600" />
              </div>
            ) : historyProjects.length === 0 ? (
              <div className="col-span-full text-center py-20 text-gray-500">Belum ada riwayat proyek (published / ditolak).</div>
            ) : (
              historyProjects.map((p) => {
                const status = (p.status || '').toLowerCase();

                let cardStyle = 'border-gray-100 hover:shadow-md';
                let badgeColor = 'bg-gray-100 text-gray-600 border-gray-200';
                let iconBg = 'bg-gray-50 text-gray-500';

                if (status === 'published' || status === 'funded') {
                  cardStyle = 'border-emerald-200 bg-emerald-50/40';
                  badgeColor = 'bg-emerald-100 text-emerald-700 border-emerald-200';
                  iconBg = 'bg-emerald-100 text-emerald-600';
                } else if (status === 'rejected') {
                  cardStyle = 'border-red-200 bg-red-50/40';
                  badgeColor = 'bg-red-100 text-red-700 border-red-200';
                  iconBg = 'bg-red-100 text-red-600';
                } else if (status.startsWith('payout')) {
                  cardStyle = 'border-blue-200 bg-blue-50/40';
                  badgeColor = 'bg-blue-100 text-blue-700 border-blue-200';
                  iconBg = 'bg-blue-100 text-blue-700';
                }

                return (
                  <div
                    key={p.id}
                    className={`
    relative group overflow-hidden
    bg-white/90 rounded-2xl border border-slate-100
    shadow-sm hover:shadow-lg hover:-translate-y-0.5
    transition-all duration-300
    ${cardStyle}
  `}
                  >
                    {/* Top accent bar */}
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-purple-500/70 via-indigo-400/70 to-emerald-400/70" />

                    <div className="p-6 pt-5 space-y-4">
                      {/* Header: Icon + Status */}
                      <div className="flex justify-between items-start gap-3">
                        <div className={`p-3 rounded-xl ${iconBg} shadow-sm`}>
                          <Building2 size={22} className="opacity-90" />
                        </div>

                        <span
                          className={`
          px-3 py-1 rounded-full text-[11px] font-semibold border
          inline-flex items-center gap-1
          bg-slate-50/80 backdrop-blur
          ${badgeColor}
        `}
                        >
                          <Clock size={11} />
                          <span className="uppercase tracking-wide">{prettyStatus(p.status)}</span>
                        </span>
                      </div>

                      {/* Title & meta */}
                      <div className="space-y-1.5">
                        <h3 className="text-base md:text-lg font-semibold text-slate-900 leading-snug line-clamp-2" title={p.name}>
                          {p.name}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <span className="font-medium text-slate-700">Oleh {p.ngo}</span>
                          </span>
                          <span className="hidden sm:inline-block text-slate-300">•</span>
                          <span>Dibuat: {p.date}</span>
                        </div>
                      </div>

                      {/* Target & financials */}
                      <div className="space-y-2.5 text-sm">
                        <p className="text-slate-600">
                          Target Donasi: <span className="font-semibold text-slate-900">{formatRupiah(p.target)}</span>
                        </p>

                        {(p.netPayout ?? 0) > 0 && (
                          <div className="mt-1 grid gap-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Dana cair ke NGO</span>
                              <span className="font-semibold text-emerald-700">{formatRupiah(p.netPayout ?? 0)}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-500">Admin fee terkumpul</span>
                              <span className="font-semibold text-orange-600">{formatRupiah(p.platformFee ?? 0)}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Token reward */}
                      {p.tokenReward > 0 && (
                        <div className="mt-1 rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-white px-3 py-2.5 flex items-center gap-2 text-xs shadow-[0_8px_20px_rgba(251,191,36,0.08)]">
                          <div className="bg-amber-100 p-1.5 rounded-full text-amber-600">
                            <Coins size={14} />
                          </div>
                          <div className="leading-tight text-amber-800">
                            <p className="font-semibold">
                              Token Reward: <span className="font-bold tracking-wide">{p.tokenReward}</span>
                            </p>
                            <p className="text-[11px] text-amber-700/80">Diperoleh dari partisipasi dalam proyek ini</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ))}
        </div>
      </section>

      {/* MODAL */}
      {isModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity duration-300" onClick={closeModal}></div>

          <div className="relative bg-white rounded-[32px] shadow-2xl w-full max-w-[420px] p-8 transform transition-all duration-300 scale-100 border border-gray-100">
            <button onClick={closeModal} className="absolute top-5 right-5 p-2 bg-gray-50 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition">
              <X size={20} />
            </button>

            {/* APPROVE PROYEK */}
            {modalType === 'approve_proyek' && (
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-6 ring-8 ring-green-50/50">
                  <div className="bg-gradient-to-br from-green-400 to-emerald-600 w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg shadow-green-200">
                    <ShieldCheck size={24} />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Verifikasi Proyek</h3>
                <p className="text-gray-500 mt-2 text-sm leading-relaxed">
                  Anda akan menyetujui proyek <br />
                  <span className="font-bold text-gray-800">&quot;{(selectedItem as ProposalItem).name}&quot;</span>.
                </p>
                <div className="w-full mt-6 mb-2 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  <label className="text-[10px] uppercase tracking-wider font-bold text-gray-400 mb-2 block text-left">Set Token Reward (TTK per unit)</label>
                  <div className="flex items-center gap-3">
                    <Coins className="text-yellow-500" size={24} />
                    <input
                      type="number"
                      value={tokenInput}
                      autoFocus
                      onChange={(e) => setTokenInput(e.target.value)}
                      className="w-full bg-transparent text-2xl font-bold text-gray-800 outline-none placeholder:text-gray-300"
                      placeholder="0"
                    />
                  </div>
                </div>
                <button onClick={handleSubmitModal} className="w-full bg-gray-800 hover:bg-gray-900 text-white font-bold py-4 rounded-2xl shadow-xl hover:shadow-2xl transition transform active:scale-[0.98]">
                  Konfirmasi &amp; Setujui
                </button>
              </div>
            )}

            {/* REJECT PROYEK / PAYOUT */}
            {(modalType === 'reject_proyek' || modalType === 'reject_wd') && (
              <div className="flex flex-col items-center text-center">
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6 ring-8 ring-red-50/50">
                  <div className="bg-gradient-to-br from-red-500 to-rose-600 w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg shadow-red-200">
                    <AlertTriangle size={24} />
                  </div>
                </div>
                <h3 className="text-2xl font-bold text-gray-800">Tolak Permintaan?</h3>
                <p className="text-gray-500 mt-2 text-sm">
                  Tindakan ini tidak dapat dibatalkan. <br />
                  Harap berikan alasan yang jelas.
                </p>
                <div className="w-full mt-6 mb-6">
                  <textarea
                    value={rejectReasonInput}
                    onChange={(e) => setRejectReasonInput(e.target.value)}
                    autoFocus
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 text-sm focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none resize-none h-32 transition"
                    placeholder="Tulis alasan penolakan di sini..."
                  />
                </div>
                <div className="flex w-full gap-3">
                  <button onClick={closeModal} className="flex-1 py-3.5 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition">
                    Batal
                  </button>
                  <button onClick={handleSubmitModal} className="flex-[2] bg-red-600 hover:bg-red-700 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-red-200 transition transform active:scale-[0.98]">
                    Tolak Permintaan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
