import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  Sprout,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  resolveAuthEmailFromIdentifier,
  sb,
} from '../lib/supabase';
import { INITIAL_CHARACTER } from '../types/game';
import { CharacterAvatar } from './CharacterArtwork';

const PLAYER_SAVES_SQL = `-- รันคำสั่งนี้ใน Supabase -> SQL Editor เพื่อสร้าง/อัปเดตตาราง player_saves
CREATE TABLE IF NOT EXISTS public.player_saves (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text,
  has_character boolean NOT NULL DEFAULT false,
  game_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.player_saves
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS has_character boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS game_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_saves TO authenticated;

ALTER TABLE public.player_saves ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own save" ON public.player_saves;
CREATE POLICY "Users can read own save"
  ON public.player_saves FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own save" ON public.player_saves;
CREATE POLICY "Users can insert own save"
  ON public.player_saves FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own save" ON public.player_saves;
CREATE POLICY "Users can update own save"
  ON public.player_saves FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);`;

interface AuthModalProps {
  fullScreenGate?: boolean;
  isCheckingSession?: boolean;
  isHydratingCloud?: boolean;
  cloudError?: string | null;
  currentUser: User | null;
  pendingEmail: string | null;
  onPendingEmailChange: (email: string | null) => void;
  onClose: () => void;
  onVerifiedRefresh: () => Promise<void>;
  onRetryCloudLoad?: () => Promise<void>;
  onForceSignOut?: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  fullScreenGate = true,
  isCheckingSession = false,
  isHydratingCloud = false,
  cloudError = null,
  currentUser,
  pendingEmail,
  onPendingEmailChange,
  onClose,
  onVerifiedRefresh,
  onRetryCloudLoad,
  onForceSignOut,
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [showSqlGuide, setShowSqlGuide] = useState(false);

  const resolvedPreview = resolveAuthEmailFromIdentifier(identifier);

  const getExactSupabaseError = (err: unknown): string => {
    if (
      err &&
      typeof err === 'object' &&
      'message' in err &&
      typeof (err as { message: unknown }).message === 'string'
    ) {
      const msg = (err as { message: string }).message;
      if (msg.toLowerCase().includes('invalid login credentials')) {
        return 'ชื่อผู้ใช้/อีเมล หรือรหัสผ่านไม่ถูกต้อง (หากยังไม่มีบัญชี กรุณากดแท็บ "สมัครสมาชิก" ก่อน)';
      }
      if (msg.toLowerCase().includes('user already registered')) {
        return 'ชื่อผู้ใช้หรืออีเมลนี้ถูกสมัครไว้แล้ว กรุณาสลับไปหน้า "เข้าสู่ระบบ"';
      }
      return msg;
    }
    if (err instanceof Error && err.message) {
      return err.message;
    }
    return 'ไม่สามารถยืนยันตัวตนกับ Supabase ได้ กรุณาลองใหม่อีกครั้ง';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!isSupabaseConfigured) {
      setErrorMsg(
        'ยังไม่ได้ตั้งค่า SUPABASE_URL และ SUPABASE_ANON_KEY กรุณานำคีย์มาวางที่ไฟล์ index.html หรือ src/lib/supabase.ts'
      );
      return;
    }

    const { email, username } = resolveAuthEmailFromIdentifier(identifier);
    if (!email) {
      setErrorMsg('กรุณากรอกชื่อผู้ใช้หรืออีเมล');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'REGISTER') {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              username,
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          onPendingEmailChange(null);
          onClose();
        } else {
          onPendingEmailChange(email);
          setInfoMsg(
            `สมัครสมาชิก (${email}) สำเร็จ! หากเปิดยืนยันอีเมลใน Supabase กรุณากดลิงก์ในอีเมล หรือปิด Confirm Email ใน Supabase Auth Settings เพื่อเข้าเล่นด้วย Username ทันที`
          );
        }
      } else {
        const { data, error } = await sb.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          if (error.message.toLowerCase().includes('email not confirmed')) {
            onPendingEmailChange(email);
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
    const targetEmail = pendingEmail ?? currentUser?.email ?? resolvedPreview.email;
    if (!targetEmail) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { error } = await sb.auth.resend({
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

  // While checking initial session or loading player_saves after login
  if (isCheckingSession || (currentUser && isHydratingCloud)) {
    return (
      <main
        aria-label="กำลังตรวจสอบข้อมูลบัญชีผู้เล่น"
        className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#D7F0FA] via-[#C6E5A3] to-[#689E47] p-4"
      >
        <div className="w-full max-w-md rounded-3xl border-2 border-[#DFCBB0] bg-[#FFFDF7] p-8 text-center shadow-2xl space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#DFCBB0] bg-[#FAF4EA]">
            <RefreshCw className="h-8 w-8 text-emerald-700 animate-spin" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#3B2818]">
            {isCheckingSession
              ? 'กำลังตรวจสอบสถานะการเข้าสู่ระบบ...'
              : 'กำลังโหลดเซฟฟาร์มจาก Supabase...'}
          </h1>
          <p className="text-xs leading-relaxed text-[#7A5E42]">
            {currentUser
              ? `กำลังดึงข้อมูลตัวละครและฟาร์มของ ${
                  (currentUser.user_metadata?.username as string | undefined) ||
                  currentUser.email ||
                  'ผู้เล่น'
                } จากตาราง player_saves`
              : 'กรุณารอสักครู่ ระบบกำลังเชื่อมต่อกับ Supabase Auth'}
          </p>
        </div>
      </main>
    );
  }

  // If authenticated user exists but cloud player_saves read failed
  if (currentUser && cloudError) {
    return (
      <main
        aria-label="เกิดข้อผิดพลาดในการโหลดเซฟ"
        className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#D7F0FA] via-[#C6E5A3] to-[#689E47] p-4 overflow-y-auto"
      >
        <div className="w-full max-w-lg rounded-3xl border-2 border-rose-300 bg-[#FFFDF7] p-6 sm:p-8 shadow-2xl space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-[#3B2818]">
                ไม่สามารถโหลดเซฟจากตาราง player_saves ได้
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-rose-700 font-medium">
                {cloudError}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {onRetryCloudLoad && (
              <button
                type="button"
                onClick={() => void onRetryCloudLoad()}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>ลองโหลดใหม่อีกครั้ง</span>
              </button>
            )}
            {onForceSignOut && (
              <button
                type="button"
                onClick={() => void onForceSignOut()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-4 py-2 text-xs font-bold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>ออกจากระบบ</span>
              </button>
            )}
          </div>

          <div className="border-t border-[#EFE3D2] pt-3">
            <button
              type="button"
              onClick={() => setShowSqlGuide((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4028] hover:text-[#3B2818] cursor-pointer"
            >
              <Database className="h-3.5 w-3.5 text-amber-600" />
              <span>ดูคำสั่ง SQL สร้างตาราง player_saves ใน Supabase</span>
              {showSqlGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showSqlGuide && (
              <pre className="mt-2 max-h-52 overflow-auto rounded-xl border border-[#DFCBB0] bg-[#1E293B] p-3 text-[11px] leading-relaxed text-amber-100 font-mono select-text">
                {PLAYER_SAVES_SQL}
              </pre>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      aria-label="หน้าเข้าสู่ระบบและสมัครสมาชิกเกมฟาร์ม 2.5D"
      className={
        fullScreenGate
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-[#CBEBF9] via-[#C3E59C] to-[#5E973D] p-4 overflow-y-auto'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto'
      }
      onClick={!fullScreenGate ? onClose : undefined}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-screen-title"
        className="w-full max-w-4xl rounded-3xl border-2 border-[#D7C09E] bg-[#FFFDF7] shadow-[0_24px_70px_rgba(43,36,29,0.28)] overflow-hidden grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Scenic Farm Showcase Column */}
        <div className="flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#EADAC3] bg-gradient-to-b from-[#E5F6D3] via-[#C8E9A3] to-[#98CF69] p-6 text-[#2B241D]">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-900">
              <Sprout className="h-4 w-4 text-emerald-700" />
              <span>ฟาร์มตามใจฉัน 2.5D · Cloud Save</span>
            </div>
            <h1
              id="auth-screen-title"
              className="font-display text-2xl sm:text-3xl font-bold leading-snug text-[#2B241D]"
            >
              เข้าสู่โลกฟาร์มผัก &amp; ตะลุยหอคอย 100 ชั้น
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-[#3F4E2D]">
              กรุณาเข้าสู่ระบบหรือสมัครสมาชิกก่อนเริ่มเล่น เพื่อซิงค์เงิน เลเวลบ้าน แปลงผัก สัตว์เลี้ยง godSSS และอุปกรณ์ตีบวก +20 บนคลาวด์อัตโนมัติ
            </p>
          </div>

          <div className="my-5 flex flex-col items-center justify-center rounded-2xl border-2 border-[#7EB458] bg-[#B4E08B]/75 py-4 shadow-inner">
            <div className="animate-bob-soft">
              <CharacterAvatar character={INITIAL_CHARACTER} size={136} />
            </div>
            <p className="mt-1 text-xs font-bold text-[#2B3D1B]">
              บันทึกข้อมูลอัตโนมัติทุก 30 วินาทีบน Supabase (ออนไลน์ 100%)
            </p>
          </div>

          <div className="space-y-1 text-[11px] font-medium text-[#354623]">
            <p>• ไอดีใหม่: เปิดหน้าสร้างตัวละคร (เลือกเพศ/แต่งตัว) ทันที</p>
            <p>• ไอดีเดิม: ล็อกอินเล่นข้ามเครื่องได้ทันที</p>
            <p>• รองรับชื่อผู้ใช้ ADMIN สำหรับผู้ดูแลระบบ</p>
          </div>
        </div>

        {/* Right Login / Register Form Column */}
        <div className="p-6 sm:p-8 flex flex-col justify-center">
          {!isSupabaseConfigured && (
            <div className="mb-4 rounded-2xl border border-amber-400 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                <div>
                  <p className="font-bold">กรุณาตั้งค่า Supabase URL และ Anon Key ก่อนใช้งาน</p>
                  <p className="mt-0.5 text-[11px] text-amber-900">
                    เปิดไฟล์ <code className="font-mono font-bold">index.html</code> หรือ{' '}
                    <code className="font-mono font-bold">src/lib/supabase.ts</code> แล้วใส่ค่าจริงของโปรเจกต์ Supabase
                  </p>
                </div>
              </div>
            </div>
          )}

          {showPendingBanner ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
                <p className="font-display text-sm font-bold">รอการยืนยันอีเมล</p>
                <p className="mt-1">
                  บัญชี <strong>{pendingEmail}</strong> รอการยืนยันอีเมลจาก Supabase Auth
                  (หากใช้อีเมลจำลองเช่น username@gmail.com แนะนำให้ปิด &ldquo;Confirm email&rdquo; ใน Supabase Dashboard &rarr; Authentication &rarr; Providers &rarr; Email)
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
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>ตรวจสอบสถานะและเข้าสู่เกม</span>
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
                  className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-red-700"
                >
                  {errorMsg}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mb-4">
                <h2 className="font-display text-xl font-bold text-[#3B2818]">
                  {mode === 'LOGIN' ? 'เข้าสู่ระบบผู้เล่น' : 'สมัครสมาชิกใหม่'}
                </h2>
                <p className="mt-1 text-xs text-[#7A5E42]">
                  ใช้ชื่อผู้ใช้ (Username) หรืออีเมล พร้อมรหัสผ่านเพื่อเข้าเล่นเกม
                </p>
              </div>

              {/* Login / Register Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EFE3D2] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('LOGIN');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    mode === 'LOGIN'
                      ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                      : 'text-[#6F553C] hover:text-[#3B2818]'
                  }`}
                >
                  <LogIn className="h-4 w-4" />
                  <span>เข้าสู่ระบบ (Login)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('REGISTER');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-colors whitespace-nowrap ${
                    mode === 'REGISTER'
                      ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                      : 'text-[#6F553C] hover:text-[#3B2818]'
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  <span>สมัครสมาชิก (Register)</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="auth-identifier"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#5C4028]"
                  >
                    <UserCheck className="h-3.5 w-3.5 text-amber-600" />
                    <span>ชื่อผู้ใช้ (Username) หรือ อีเมล</span>
                  </label>
                  <input
                    id="auth-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="เช่น farmer01, ADMIN หรือ name@example.com"
                    className="min-h-[44px] w-full rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-2 text-sm font-medium text-[#3B2818] focus:border-amber-500 focus:bg-white focus:outline-none"
                  />
                  {resolvedPreview.isSyntheticEmail && (
                    <p className="mt-1 text-[11px] text-[#7A5E42]">
                      ระบบแปลงเป็นอีเมลเข้าสู่ระบบอัตโนมัติ:{' '}
                      <span className="font-mono font-semibold text-[#5C4028]">
                        {resolvedPreview.email}
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#5C4028]"
                  >
                    <Lock className="h-3.5 w-3.5 text-amber-600" />
                    <span>รหัสผ่าน (Password อย่างน้อย 6 ตัวอักษร)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'LOGIN' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="min-h-[44px] w-full rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] pl-3.5 pr-11 py-2 text-sm text-[#3B2818] focus:border-amber-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#EFE3D2] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {infoMsg && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-900">
                    {infoMsg}
                  </p>
                )}

                {errorMsg && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-red-700"
                  >
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {mode === 'LOGIN' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  <span>
                    {loading
                      ? 'กำลังเชื่อมต่อ Supabase...'
                      : mode === 'LOGIN'
                      ? 'เข้าสู่ระบบและโหลดฟาร์ม'
                      : 'สมัครสมาชิกใหม่'}
                  </span>
                </button>
              </form>

              <div className="mt-5 border-t border-[#EFE3D2] pt-3">
                <button
                  type="button"
                  onClick={() => setShowSqlGuide((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7A5E42] hover:text-[#3B2818] cursor-pointer"
                >
                  <Database className="h-3.5 w-3.5 text-amber-600" />
                  <span>ดูคำสั่ง SQL สร้างตาราง player_saves (สำหรับตั้งค่า Supabase ครั้งแรก)</span>
                  {showSqlGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {showSqlGuide && (
                  <pre className="mt-2 max-h-44 overflow-auto rounded-xl border border-[#DFCBB0] bg-[#1E293B] p-3 text-[10px] leading-relaxed text-amber-100 font-mono select-text">
                    {PLAYER_SAVES_SQL}
                  </pre>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
};
