import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, UserCheck, X } from 'lucide-react';
import { AdminPlayerSummary, fetchAllPlayersForAdmin } from '../lib/farmRepository';
import { CROPS } from '../types/game';

interface AdminDashboardModalProps {
  onClose: () => void;
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({ onClose }) => {
  const [players, setPlayers] = useState<AdminPlayerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadPlayers = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchAllPlayersForAdmin();
      setPlayers(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายชื่อผู้เล่นได้');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPlayers();
  }, []);

  const admins = players.filter((p) => p.role === 'admin');
  const users = players.filter((p) => p.role !== 'admin');

  const formatPlotSummary = (plots: AdminPlayerSummary['plots']) => {
    const active = plots.filter((p) => p.status !== 'EMPTY' && p.cropId);
    if (active.length === 0) return `ว่างทั้ง ${plots.length} แปลง`;
    return active
      .map((p) => `${p.cropId ? CROPS[p.cropId].nameTh : ''} (${p.status === 'READY' ? 'สุกแล้ว' : p.status === 'NEEDS_WATER' ? 'รอรดน้ำ' : 'กำลังโต'})`)
      .join(', ');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
        className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE3D2] pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-amber-600" />
            <div>
              <h2 id="admin-modal-title" className="font-display text-lg font-bold text-[#3B2818]">
                ข้อมูลผู้เล่นในระบบ (ID: admin vs ID: user)
              </h2>
              <p className="text-xs text-[#7A5E42]">
                แสดงบัญชีผู้ดูแลและบัญชีผู้เล่นทั่วไป พร้อมเหรียญ เมล็ดพันธุ์ และสถานะแปลงผัก
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadPlayers}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
              aria-label="รีเฟรชข้อมูล"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#FAF4EA]"
              aria-label="ปิดหน้าต่างจัดการ"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
            {errorMsg}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-[#7A5E42]">กำลังโหลดข้อมูลฐานข้อมูล...</p>
        ) : (
          <div className="mt-5 space-y-6">
            {/* Admin Group */}
            <div>
              <h3 className="font-display text-sm font-bold text-amber-800 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" />
                <span>กลุ่ม ID: admin ({admins.length} บัญชี)</span>
              </h3>
              <div className="mt-2.5 divide-y divide-[#EFE3D2] rounded-2xl border border-[#EADBC8] bg-[#FAF4EA]">
                {admins.length === 0 ? (
                  <p className="p-4 text-xs text-[#7A5E42]">ยังไม่มีบัญชีผู้ดูแล</p>
                ) : (
                  admins.map((p) => (
                    <div key={p.uid} className="p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#3B2818]">
                          {p.email} · ID: admin
                        </span>
                        <span className="tabular-nums font-semibold text-amber-700">
                          {p.coins.toLocaleString('th-TH')} เหรียญ · น้ำยา {p.potions}
                        </span>
                      </div>
                      <p className="mt-1 text-[#6F553C] tabular-nums">
                        เมล็ด: แครอท {p.seeds.carrot} · ข้าวโพด {p.seeds.corn} · มะเขือเทศ{' '}
                        {p.seeds.tomato}
                      </p>
                      <p className="mt-0.5 text-[#7A5E42]">
                        แปลงผัก ({p.plots.length} แปลง): {formatPlotSummary(p.plots)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* User Group */}
            <div>
              <h3 className="font-display text-sm font-bold text-[#3B2818] flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-emerald-700" />
                <span>กลุ่ม ID: user ({users.length} บัญชี)</span>
              </h3>
              <div className="mt-2.5 divide-y divide-[#EFE3D2] rounded-2xl border border-[#EADBC8] bg-[#FAF4EA]">
                {users.length === 0 ? (
                  <p className="p-4 text-xs text-[#7A5E42]">ยังไม่มีบัญชีผู้เล่นทั่วไป</p>
                ) : (
                  users.map((p) => (
                    <div key={p.uid} className="p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#3B2818]">
                          {p.email} · ID: user
                        </span>
                        <span className="tabular-nums font-semibold text-amber-700">
                          {p.coins.toLocaleString('th-TH')} เหรียญ · น้ำยา {p.potions}
                        </span>
                      </div>
                      <p className="mt-1 text-[#6F553C] tabular-nums">
                        เมล็ด: แครอท {p.seeds.carrot} · ข้าวโพด {p.seeds.corn} · มะเขือเทศ{' '}
                        {p.seeds.tomato}
                      </p>
                      <p className="mt-0.5 text-[#7A5E42]">
                        แปลงผัก ({p.plots.length} แปลง): {formatPlotSummary(p.plots)}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
