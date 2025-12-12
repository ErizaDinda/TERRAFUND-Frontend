'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

// IMPORT KOMPONEN ASLI (tidak mengubah desain)
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Navbar from '@/components/Navbar';
import { cn } from '@/lib/utils';

// --- Interface dari BE ---
interface Project {
  id: number;
  title: string;
  slug: string;
  current_amount: number;
  fundraised_amount: number;
  target_amount: number;
  thumbnail: string;
  organization_name: string;
  category_name: string;
  progress_percentage?: number;
  icon?: string;
}

export default function ProjectList() {
  const PROJECT_LIST_ENDPOINT = 'http://localhost:3001/api/projects/published';

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('all');

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(PROJECT_LIST_ENDPOINT);
      if (!response.ok) throw new Error('Gagal fetch proyek');

      const result = await response.json();

      if (Array.isArray(result)) {
        const processedProjects = result.map((p) => ({
          ...p,
          progress_percentage: p.target_amount > 0 ? Math.round((p.fundraised_amount / p.target_amount) * 100) : 0,
          icon: p.category_name === 'Lingkungan' ? '🌱' : p.category_name === 'Pendidikan' ? '📚' : '💡',
        }));

        setProjects(processedProjects);
      } else {
        throw new Error('Format data salah');
      }
    } catch (err) {
      setError('Gagal memuat proyek dari server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const placeholderProjects = Array(3).fill({
    id: 'placeholder',
    title: 'Memuat Proyek...',
    organization_name: '...',
    icon: '⏳',
    progress_percentage: 0,
    current_amount: 0,
    target_amount: 0,
  });

  const displayProjects = loading ? placeholderProjects : projects;

  return (
    <div className="w-full min-h-screen">
      <Navbar />

      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white py-16 px-6">
        <h1 className="text-4xl font-bold mb-2">Proyek Sosial & Lingkungan</h1>
        <p className="opacity-90 text-lg">Temukan proyek yang ingin Anda dukung</p>
      </div>

      {error && <div className="max-w-6xl mx-auto px-6 py-4 mt-6 text-red-700 bg-red-100 border border-red-300 rounded-lg">{error}</div>}

      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 py-12 px-6">
        {loading && <p className="col-span-full text-center text-gray-500">Memuat data proyek...</p>}

        {displayProjects.map((p, idx) => (
          <Card
            key={p.id === 'placeholder' ? idx : p.id}
            className={cn(
              'group relative overflow-hidden border-border/70 bg-card/95 shadow-sm flex flex-col p-0',
              !loading && 'hover:-translate-y-1 hover:shadow-xl transition-all duration-300',
              loading && 'opacity-60 animate-pulse pointer-events-none'
            )}
          >
            {/* Banner / Icon */}
            <div className="h-40 bg-gradient-to-br from-indigo-500 via-purple-500 to-violet-500 relative flex items-center justify-center">
              <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_top,_#fff,_transparent_55%)]" />

              <span className="relative text-5xl text-white drop-shadow-md">{p.icon ?? '🛠️'}</span>

              {!loading && (
                <div className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-black/10 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm border border-white/25">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  <span>{p.progress_percentage ?? 0}% tercapai</span>
                </div>
              )}
            </div>

            <CardContent className="p-5 flex flex-col gap-4">
              {/* Title + NGO */}
              <div>
                <h3 className="text-base md:text-lg font-semibold text-slate-900 leading-snug line-clamp-2">{loading ? <span className="inline-block h-5 w-3/4 rounded bg-slate-100" /> : p.title}</h3>
                <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
                  {loading ? (
                    <span className="inline-block h-4 w-1/2 rounded bg-slate-50" />
                  ) : (
                    <>
                      <span className="text-sm">🏢</span>
                      <span className="font-medium text-slate-600">{p.organization_name}</span>
                    </>
                  )}
                </p>
              </div>

              {/* Progress */}
              <div className="space-y-2">
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500" style={{ width: `${p.progress_percentage ?? 0}%` }} />
                </div>

                {!loading && (
                  <div className="flex items-baseline justify-between text-xs">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-emerald-700">{formatRupiah(p.fundraised_amount)}</p>
                      <p className="text-[11px] text-slate-500">dari {formatRupiah(p.target_amount)}</p>
                    </div>
                    <p className="text-[11px] font-medium text-slate-500">{p.progress_percentage ?? 0}% tercapai</p>
                  </div>
                )}

                {loading && (
                  <div className="space-y-1">
                    <div className="h-4 w-24 rounded bg-slate-100" />
                    <div className="h-3 w-20 rounded bg-slate-50" />
                  </div>
                )}
              </div>

              {/* Button */}
              <div className="pt-1">
                {loading ? (
                  <div className="h-9 w-full rounded-md bg-slate-100" />
                ) : (
                  <Button asChild className="w-full">
                    <Link href={`/proyek/${p.id}`}>Lihat Detail</Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
