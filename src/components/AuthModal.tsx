import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { CheckCircle2, LogIn, Mail, RefreshCw, UserPlus, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface AuthModalProps {
  currentUser: User | null;
  pendingEmail: string | null;
  onPendingEmailChange: (email: string | null) => void;
  onClose: () => void;
  onVerifiedRefresh: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  currentUser,
  pendingEmail,
  onPendingEmailChange,
  onClose,
  onVerifiedRefresh,
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const getExactSupabaseError = (err: unknown): string => {
    if (err && typeof err === 'object' && 'message' in err && typeof (err as { message: unknown }).message === 'string') {
      return (err as { message: string }).message;
    }
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return 'Authentication failed';
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    setLoading(true);
    const trimmedEmail = email.trim();

    try {
      if (mode === 'REGISTER') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;

        if (data.session) {
          onPendingEmailChange(null);
          onClose();
        } else {
          onPendingEmailChange(trimmedEmail);
          setInfoMsg(
            'สมัครสมาชิกสำเร็จ! ระบบได้ส่งลิงก์ยืนยันไปยังอีเมลของคุณแล้ว กรุณากดยืนยันก่อนเข้าสู่ระบบ'
          );
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          if (error.message.toLowerCase().includes('email not confirmed')) {
            onPendingEmailChange(trimmedEmail);
          }
          throw error;
        }
        if (data.session) {
          onPendingEmailChange(null);
          onClose();
        }
      }
    } catch (err) {
      setErrorMsg(getExactSupabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = pendingEmail ?? currentUser?.email ?? email.trim();
    if (!targetEmail) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw error;
      setInfoMsg('ส่งอีเมลยืนยันอีกครั้งเรียบร้อยแล้ว กรุณาตรวจสอบกล่องจดหมายของคุณ');
    } catch (err) {
      setErrorMsg(getExactSupabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  const showPendingBanner = Boolean(pendingEmail && !currentUser);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE3D2] pb-4">
          <div>
            <h2 id="auth-modal-title" className="font-display text-lg font-bold text-[#3B2818]">
              บัญชีผู้เล่น Supabase & บันทึกอัตโนมัติ
            </h2>
            <p className="text-xs text-[#7A5E42]">
              บันทึกเหรียญ เมล็ดพันธุ์ และสถานะแปลงผักลงฐานข้อมูล Supabase อัตโนมัติ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#FAF4EA]"
            aria-label="ปิดหน้าต่างบัญชี"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {showPendingBanner ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
              <p className="font-display text-sm font-bold">รอการยืนยันอีเมล</p>
              <p className="mt-1">
                บัญชี <strong>{pendingEmail}</strong> ยังไม่ได้ยืนยันอีเมล กรุณากดลิงก์ในกล่องจดหมายเพื่อเปิดใช้งานการบันทึกข้อมูลลง Supabase
              </p>
            </div>

            {infoMsg && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                {infoMsg}
              </p>
            )}

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  await onVerifiedRefresh();
                  setLoading(false);
                }}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>ฉันยืนยันอีเมลแล้ว (ตรวจสอบสถานะ)</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleResendVerification}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-4 py-2 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>ส่งอีเมลยืนยันอีกครั้ง</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onPendingEmailChange(null);
                  setMode('LOGIN');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl text-xs font-semibold text-[#7A5E42] hover:bg-[#FAF4EA] cursor-pointer"
              >
                กลับไปหน้าเข้าสู่ระบบ
              </button>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-red-600"
              >
                {errorMsg}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#EFE3D2] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('LOGIN');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === 'LOGIN'
                    ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                    : 'text-[#6F553C] hover:text-[#3B2818]'
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>เข้าสู่ระบบ</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('REGISTER');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === 'REGISTER'
                    ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                    : 'text-[#6F553C] hover:text-[#3B2818]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>สมัครสมาชิก</span>
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-xs font-semibold text-[#5C4028]"
                >
                  อีเมล
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="min-h-[42px] w-full rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-2 text-sm text-[#3B2818] focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1 block text-xs font-semibold text-[#5C4028]"
                >
                  รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[42px] w-full rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-2 text-sm text-[#3B2818] focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>

              {infoMsg && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-900">
                  {infoMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-amber-950 hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
              >
                <Mail className="h-4 w-4" />
                <span>
                  {loading
                    ? 'กำลังดำเนินการ...'
                    : mode === 'LOGIN'
                    ? 'เข้าสู่ระบบด้วยอีเมล'
                    : 'สมัครสมาชิกด้วยอีเมล'}
                </span>
              </button>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-red-600"
                >
                  {errorMsg}
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};
