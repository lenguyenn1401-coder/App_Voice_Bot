import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Fan,
  Flame,
  Minus,
  OctagonX,
  Pause,
  Play,
  Plus,
  Power,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Square,
  Thermometer,
  X,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiFetch, triggerHaptic } from '../lib/api';
import type { GrillPreset, RealtimeSnapshot } from '../types';

interface SmartGrillViewProps {
  snapshot: RealtimeSnapshot;
  onBack: () => void;
  onSnapshotUpdate: (snap: RealtimeSnapshot) => void;
}

/** Phải khớp với bảng chế độ trong server/engine.ts (select_preset). */
const PRESETS: Array<{ id: GrillPreset; label: string; temp: number; mins: number; fan: number; rpm: number; rotate: boolean }> = [
  { id: 'meat', label: 'Nướng thịt', temp: 210, mins: 15, fan: 70, rpm: 4, rotate: true },
  { id: 'chicken', label: 'Nướng gà', temp: 195, mins: 25, fan: 60, rpm: 3, rotate: true },
  { id: 'fish', label: 'Nướng cá', temp: 175, mins: 12, fan: 50, rpm: 2, rotate: false },
  { id: 'veggies', label: 'Nướng rau', temp: 160, mins: 8, fan: 40, rpm: 5, rotate: true },
  { id: 'keep_warm', label: 'Giữ ấm', temp: 70, mins: 30, fan: 30, rpm: 1, rotate: false },
  { id: 'custom', label: 'Tùy chỉnh', temp: 0, mins: 0, fan: 0, rpm: 0, rotate: false },
];

const card = 'p-5 rounded-xl bg-white dark:bg-[#131C2A] border border-slate-200/80 dark:border-slate-800';
const btnOutline =
  'h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C2A] text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
const btnPrimary =
  'h-11 px-3 rounded-lg bg-[#0F62FE] hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SmartGrillView: React.FC<SmartGrillViewProps> = ({
  snapshot,
  onBack,
  onSnapshotUpdate,
}) => {
  const { grill, tasks } = snapshot;
  const grillTasks = tasks.filter((t) => t.projectId === 'grill');

  const [targetInput, setTargetInput] = useState(String(grill.targetTempC));
  const [maxLimitInput, setMaxLimitInput] = useState(String(grill.maxTempLimitC));
  const [timerMinsInput, setTimerMinsInput] = useState(String(Math.round(grill.timerTotalSec / 60)));
  const [fanSpeedDraft, setFanSpeedDraft] = useState(grill.fanSpeed);
  const [rpmDraft, setRpmDraft] = useState(grill.rotisserieSpeedRpm);
  const [showHeatConfirm, setShowHeatConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setTargetInput(String(grill.targetTempC));
  }, [grill.targetTempC]);

  useEffect(() => {
    setMaxLimitInput(String(grill.maxTempLimitC));
  }, [grill.maxTempLimitC]);

  useEffect(() => {
    setFanSpeedDraft(grill.fanSpeed);
  }, [grill.fanSpeed]);

  useEffect(() => {
    setRpmDraft(grill.rotisserieSpeedRpm);
  }, [grill.rotisserieSpeedRpm]);

  // Play crisp Web Audio notification chime when alarmActive becomes true
  useEffect(() => {
    if (!grill.alarmActive) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // Audio playback blocked before interaction
    }
  }, [grill.alarmActive]);

  async function sendGrillCommand(
    action: string,
    value: Record<string, unknown> = {},
    taskId = 'grill_heater',
    confirmDangerous = false
  ) {
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ snapshot: RealtimeSnapshot }>('/api/commands', {
        method: 'POST',
        body: JSON.stringify({
          projectId: 'grill',
          taskId,
          action,
          value,
          confirmDangerous,
        }),
      });
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể thực hiện lệnh bếp nướng.');
    }
  }

  function getTempColor(temp: number) {
    if (temp >= grill.maxTempLimitC - 10 || grill.overheatAlert) return { stroke: '#DC2626', text: 'text-red-600 dark:text-red-400', label: 'Quá nhiệt' };
    if (temp >= Math.max(120, grill.targetTempC - 15)) return { stroke: '#EA580C', text: 'text-orange-600 dark:text-orange-400', label: 'Đạt mức nướng' };
    if (temp >= 60) return { stroke: '#CA8A04', text: 'text-yellow-600 dark:text-yellow-400', label: 'Đang tăng nhiệt' };
    return { stroke: '#0F62FE', text: 'text-[#0F62FE] dark:text-blue-400', label: 'Nhiệt độ thấp' };
  }

  const gaugeStyle = getTempColor(grill.currentTempC);
  const progressRatio = Math.min(1, Math.max(0, grill.currentTempC / Math.max(250, grill.maxTempLimitC)));
  const arcRadius = 82;
  const arcCircumference = Math.PI * arcRadius;
  const dashOffset = arcCircumference * (1 - progressRatio);
  const targetRatio = Math.min(1, grill.targetTempC / Math.max(250, grill.maxTempLimitC));
  const targetAngle = Math.PI * (1 - targetRatio);
  const targetX = 100 + arcRadius * Math.cos(targetAngle);
  const targetY = 100 - arcRadius * Math.sin(targetAngle);

  const timerFormatted = fmt(grill.timerRemainingSec);
  const sessionRunning = grill.heaterOn;
  const timerState = !grill.timerEnabled ? 'Chưa chạy' : grill.timerPaused ? 'Tạm dừng' : 'Đang đếm ngược';
  const fanSpinSec = grill.fanOn ? Math.max(0.25, 1.6 - grill.fanSpeed / 70) : 0;
  const rotSpinSec = grill.rotisserieOn ? Math.max(0.8, 6 / grill.rotisserieSpeedRpm) : 0;

  const bannerText =
    errorMsg ||
    grill.safetyLockReason ||
    (grill.alarmActive ? 'Hết thời gian nướng! Phiên nướng và động cơ quay đã dừng.' : null);
  const bannerDanger = Boolean(errorMsg) || grill.overheatAlert || !grill.sensorHealthy || !grill.online;

  return (
    <div className="space-y-5">
      {/* Header + Dừng khẩn cấp */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Quay lại trang chủ"
            className="h-10 px-3 shrink-0 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C2A] text-sm font-medium flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Quay lại trang chủ</span>
            <span className="sm:hidden">Trang chủ</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Bếp nướng thông minh</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bếp nướng than mini · Cảm biến nhiệt K-Type · Quạt hút khói · Động cơ quay vỉ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            triggerHaptic([40, 30, 40]);
            sendGrillCommand('emergency_stop', {}, 'grill_alert');
          }}
          className="h-12 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center gap-2 shadow-md cursor-pointer w-full sm:w-auto justify-center"
        >
          <OctagonX className="w-5 h-5" />
          <span>DỪNG KHẨN CẤP</span>
        </button>
      </div>

      {/* Cảnh báo an toàn */}
      {bannerText && (
        <div
          role="alert"
          className={`p-3.5 rounded-xl border text-sm flex flex-wrap items-center justify-between gap-3 ${
            bannerDanger
              ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-800 dark:text-red-200'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {grill.alarmActive ? <BellRing className="w-5 h-5 shrink-0" /> : <ShieldAlert className="w-5 h-5 shrink-0" />}
            <span>{bannerText}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              if (grill.alarmActive || grill.safetyLockReason) sendGrillCommand('dismiss_alarm', {}, 'grill_alert');
            }}
            className="h-9 px-3 rounded-lg bg-white/80 dark:bg-slate-900/70 text-xs font-semibold cursor-pointer"
          >
            Xác nhận & tắt cảnh báo
          </button>
        </div>
      )}
      {grill.powerLossBlocked && (
        <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-sm text-amber-900 dark:text-amber-200 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          Bếp vừa mất điện/mất kết nối nên sẽ không tự chạy lại. Kiểm tra bếp tại chỗ rồi bấm “Bắt đầu nướng” để chạy lại.
        </div>
      )}

      {/* 1. THANH TRẠNG THÁI */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
        {[
          { label: 'Kết nối', val: grill.online ? 'Trực tuyến' : 'Ngoại tuyến', cls: grill.online ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600' },
          { label: 'Trạng thái bếp', val: grill.grillState },
          { label: 'Nhiệt độ hiện tại', val: `${grill.currentTempC.toFixed(1)}°C`, cls: gaugeStyle.text },
          { label: 'Nhiệt độ mục tiêu', val: `${grill.targetTempC}°C` },
          { label: 'Thời gian còn lại', val: grill.timerEnabled ? timerFormatted : '—' },
          { label: 'Quạt hút khói', val: grill.fanOn ? `${grill.fanAuto ? 'Tự động ' : ''}${grill.fanSpeed}%` : 'Đã dừng', cls: grill.fanOn ? 'text-emerald-600 dark:text-emerald-400' : '' },
          { label: 'Động cơ quay', val: grill.rotisserieOn ? `${grill.rotisserieSpeedRpm} vòng/phút` : 'Tạm dừng', cls: grill.rotisserieOn ? 'text-emerald-600 dark:text-emerald-400' : '' },
          { label: 'Cảm biến nhiệt', val: grill.sensorHealthy ? 'Bình thường' : 'LỖI', cls: grill.sensorHealthy ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600' },
        ].map((st) => (
          <div key={st.label} className="p-3 rounded-xl bg-white dark:bg-[#131C2A] border border-slate-200/80 dark:border-slate-800 min-w-0">
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{st.label}</div>
            <div className={`mt-1 text-sm font-bold truncate ${st.cls || ''}`}>{st.val}</div>
          </div>
        ))}
      </div>

      {/* 2. ĐỒNG HỒ NHIỆT ĐỘ + BIỂU ĐỒ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-5 ${card} flex flex-col items-center justify-between`}>
          <div className="w-full flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-orange-500" /> Đồng hồ nhiệt độ
            </h2>
            <span className={`text-xs font-semibold ${gaugeStyle.text}`}>{gaugeStyle.label}</span>
          </div>

          <div className="relative w-full max-w-[280px] aspect-[200/120] flex items-end justify-center my-2">
            <svg viewBox="0 0 200 120" className="w-full h-full overflow-visible" aria-hidden="true">
              <path d="M 18 100 A 82 82 0 0 1 182 100" fill="none" stroke="currentColor" strokeWidth="16" strokeLinecap="round" className="text-slate-200 dark:text-slate-800" />
              <path
                d="M 18 100 A 82 82 0 0 1 182 100"
                fill="none"
                stroke={gaugeStyle.stroke}
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={arcCircumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
              <circle cx={targetX} cy={targetY} r="5" fill="#fff" stroke="#64748B" strokeWidth="2.5" />
            </svg>
            <div className="absolute bottom-0 text-center">
              <div className={`text-4xl font-mono font-bold tabular-nums ${gaugeStyle.text}`}>{grill.currentTempC.toFixed(1)}°C</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Mục tiêu {grill.targetTempC}°C · Giới hạn {grill.maxTempLimitC}°C
              </div>
            </div>
          </div>

          <div className="w-full flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#0F62FE]" />Thấp</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500" />Đang tăng</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" />Đạt mức nướng</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-600" />Quá nhiệt</span>
          </div>

          <div className="w-full grid grid-cols-2 gap-2 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onClick={() => setShowHeatConfirm(true)} disabled={!grill.sensorHealthy || !grill.online || sessionRunning} className={`${btnPrimary} col-span-2`}>
              <Play className="w-4 h-4" /> <span>Bắt đầu nướng</span>
            </button>
            <button type="button" onClick={() => sendGrillCommand('pause_grill', {}, 'grill_heater')} disabled={!sessionRunning} className={btnOutline}>
              <Pause className="w-4 h-4" /> <span>Tạm dừng</span>
            </button>
            <button type="button" onClick={() => sendGrillCommand('stop_grill', {}, 'grill_heater')} className={btnOutline}>
              <Power className="w-4 h-4" /> <span>Kết thúc</span>
            </button>
          </div>
          {!grill.sensorHealthy && (
            <p className="w-full mt-2 text-xs text-red-600 dark:text-red-400">Cảm biến nhiệt đang lỗi: không thể bắt đầu nướng hoặc chạy chế độ tự động.</p>
          )}
        </div>

        <div className={`lg:col-span-7 ${card} flex flex-col`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold">Biểu đồ nhiệt độ theo thời gian</h2>
            <span className="text-xs font-mono text-slate-400">Cập nhật mỗi 2 giây</span>
          </div>
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={grill.tempHistory} margin={{ left: -12, right: 8, top: 4 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} minTickGap={24} />
                <YAxis domain={[20, Math.max(260, grill.maxTempLimitC + 20)]} tick={{ fontSize: 11 }} unit="°" />
                <Tooltip />
                <Area type="monotone" dataKey="targetTempC" name="Mục tiêu (°C)" stroke="#94A3B8" strokeDasharray="4 4" fillOpacity={0} isAnimationActive={false} />
                <Area type="monotone" dataKey="currentTempC" name="Hiện tại (°C)" stroke={gaugeStyle.stroke} fill={gaugeStyle.stroke} fillOpacity={0.16} strokeWidth={2.5} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. QUẠT HÚT KHÓI · ĐỘNG CƠ QUAY · HẸN GIỜ */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* Quạt hút khói */}
        <div className={`${card} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Fan className="w-4 h-4 text-[#0F62FE]" /> Quạt hút khói
            </h2>
            <span className={`text-xs font-semibold ${grill.fanOn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
              {grill.fanOn ? 'Đang chạy' : 'Đã dừng'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-[#0B111A] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
              <Fan
                className={`w-9 h-9 ${grill.fanOn ? 'text-[#0F62FE] animate-spin' : 'text-slate-400'}`}
                style={grill.fanOn ? { animationDuration: `${fanSpinSec}s` } : undefined}
              />
            </div>
            <div className="flex-1">
              <div className="text-2xl font-mono font-bold tabular-nums">{fanSpeedDraft}%</div>
              <div className="text-xs text-slate-500">{grill.fanAuto ? 'Chế độ hút khói tự động' : 'Điều khiển thủ công'}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={grill.fanOn}
              aria-label="Bật/tắt quạt hút khói"
              onClick={() => sendGrillCommand('toggle_fan', { on: !grill.fanOn }, 'grill_fan')}
              className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer ${grill.fanOn ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'}`}
            >
              <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all ${grill.fanOn ? 'left-7' : 'left-1'}`} />
            </button>
          </div>
          <div>
            <label htmlFor="fan-speed" className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Tốc độ quạt</span>
              <span className="font-mono">0–100%</span>
            </label>
            <input
              id="fan-speed"
              type="range"
              min={0}
              max={100}
              step={5}
              value={fanSpeedDraft}
              onChange={(e) => setFanSpeedDraft(Number(e.target.value))}
              onPointerUp={() => sendGrillCommand('toggle_fan', { speed: fanSpeedDraft }, 'grill_fan')}
              onKeyUp={() => sendGrillCommand('toggle_fan', { speed: fanSpeedDraft }, 'grill_fan')}
              className="w-full accent-[#0F62FE] h-8"
            />
          </div>
          <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#0B111A] border border-slate-200/70 dark:border-slate-800 cursor-pointer">
            <span>
              <span className="block text-sm font-semibold">Hút khói tự động</span>
              <span className="block text-xs text-slate-500">Tự tăng/giảm tốc độ theo nhiệt độ bếp</span>
            </span>
            <input
              type="checkbox"
              checked={grill.fanAuto}
              disabled={!grill.sensorHealthy && !grill.fanAuto}
              onChange={(e) => sendGrillCommand('set_fan_auto', { auto: e.target.checked }, 'grill_fan')}
              className="w-5 h-5 accent-[#0F62FE]"
            />
          </label>
        </div>

        {/* Động cơ quay */}
        <div className={`${card} space-y-4`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <RotateCw className="w-4 h-4 text-[#0F62FE]" /> Động cơ quay vỉ
            </h2>
            <span className={`text-xs font-semibold ${grill.rotisserieOn ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
              {grill.rotisserieOn ? 'Đang quay' : 'Tạm dừng'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-[#0B111A] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
              {grill.rotisserieDirection === 'cw' ? (
                <RotateCw className={`w-9 h-9 ${grill.rotisserieOn ? 'text-orange-500 animate-spin' : 'text-slate-400'}`} style={grill.rotisserieOn ? { animationDuration: `${rotSpinSec}s` } : undefined} />
              ) : (
                <RotateCcw className={`w-9 h-9 ${grill.rotisserieOn ? 'text-orange-500 animate-spin [animation-direction:reverse]' : 'text-slate-400'}`} style={grill.rotisserieOn ? { animationDuration: `${rotSpinSec}s` } : undefined} />
              )}
            </div>
            <div className="flex-1">
              <div className="text-2xl font-mono font-bold tabular-nums">{rpmDraft} <span className="text-sm font-semibold">vòng/phút</span></div>
              <div className="text-xs text-slate-500">Đã hoạt động: <span className="font-mono">{fmt(grill.rotisserieRunSec)}</span></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => sendGrillCommand('toggle_rotisserie', { on: !grill.rotisserieOn }, 'grill_rotisserie')}
              className={grill.rotisserieOn ? btnOutline : btnPrimary}
            >
              {grill.rotisserieOn ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{grill.rotisserieOn ? 'Tạm dừng quay' : 'Bật quay vỉ'}</span>
            </button>
            <div className="grid grid-cols-2 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden" role="group" aria-label="Chiều quay">
              {(['cw', 'ccw'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={grill.rotisserieDirection === d}
                  onClick={() => sendGrillCommand('set_rotisserie', { direction: d }, 'grill_rotisserie')}
                  className={`h-11 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    grill.rotisserieDirection === d ? 'bg-[#0F62FE] text-white' : 'bg-white dark:bg-[#131C2A] hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {d === 'cw' ? <RotateCw className="w-3.5 h-3.5" /> : <RotateCcw className="w-3.5 h-3.5" />}
                  {d === 'cw' ? 'Thuận' : 'Ngược'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="rot-speed" className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Tốc độ quay</span>
              <span className="font-mono">1–10 vòng/phút</span>
            </label>
            <input
              id="rot-speed"
              type="range"
              min={1}
              max={10}
              value={rpmDraft}
              onChange={(e) => setRpmDraft(Number(e.target.value))}
              onPointerUp={() => sendGrillCommand('set_rotisserie', { speedRpm: rpmDraft }, 'grill_rotisserie')}
              onKeyUp={() => sendGrillCommand('set_rotisserie', { speedRpm: rpmDraft }, 'grill_rotisserie')}
              className="w-full accent-[#0F62FE] h-8"
            />
          </div>
        </div>

        {/* Hẹn giờ */}
        <div className={`${card} space-y-4 md:col-span-2 xl:col-span-1`}>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#0F62FE]" /> Hẹn giờ nướng
            </h2>
            <span className={`text-xs font-semibold ${grill.timerEnabled && !grill.timerPaused ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>{timerState}</span>
          </div>
          <div className="text-4xl font-mono font-bold text-center py-3 rounded-xl bg-slate-50 dark:bg-[#0B111A] tabular-nums" aria-live="polite">
            {timerFormatted}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="timer-mins" className="text-xs text-slate-500 shrink-0">Số phút</label>
            <input
              id="timer-mins"
              type="number"
              inputMode="numeric"
              min={1}
              max={120}
              value={timerMinsInput}
              onChange={(e) => setTimerMinsInput(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B111A] text-sm font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {!grill.timerEnabled ? (
              <button
                type="button"
                onClick={() => sendGrillCommand('set_timer', { seconds: Math.min(120, Math.max(1, Number(timerMinsInput) || 1)) * 60, enabled: true }, 'grill_timer')}
                className={`${btnPrimary} col-span-2`}
              >
                <Play className="w-4 h-4" /> Bắt đầu
              </button>
            ) : (
              <>
                {grill.timerPaused ? (
                  <button type="button" onClick={() => sendGrillCommand('timer_resume', {}, 'grill_timer')} className={btnPrimary}>
                    <Play className="w-4 h-4" /> Tiếp tục
                  </button>
                ) : (
                  <button type="button" onClick={() => sendGrillCommand('timer_pause', {}, 'grill_timer')} className={btnOutline}>
                    <Pause className="w-4 h-4" /> Tạm dừng
                  </button>
                )}
                <button type="button" onClick={() => sendGrillCommand('timer_cancel', {}, 'grill_timer')} className={btnOutline}>
                  <X className="w-4 h-4" /> Hủy
                </button>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500">Khi hết giờ, bếp phát chuông cảnh báo và dừng phiên nướng, động cơ quay.</p>
        </div>
      </div>

      {/* 4. NHIỆT ĐỘ MỤC TIÊU + CHẾ ĐỘ NƯỚNG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className={`${card} space-y-4`}>
          <h2 className="text-sm font-bold">Nhiệt độ mục tiêu & giới hạn an toàn</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Giảm 5°C"
              onClick={() => sendGrillCommand('set_target_temp', { targetTempC: grill.targetTempC - 5 }, 'grill_heater')}
              className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              aria-label="Nhiệt độ mục tiêu (°C)"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="flex-1 min-w-0 h-11 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B111A] text-center font-mono font-bold"
            />
            <button
              type="button"
              aria-label="Tăng 5°C"
              onClick={() => sendGrillCommand('set_target_temp', { targetTempC: grill.targetTempC + 5 }, 'grill_heater')}
              className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => sendGrillCommand('set_target_temp', { targetTempC: Number(targetInput) }, 'grill_heater')} className={btnPrimary}>
              Đặt
            </button>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
              <span>Mức nhiệt đã lưu</span>
              <button type="button" onClick={() => sendGrillCommand('save_favorite_temp', { tempC: grill.targetTempC }, 'grill_heater')} className="text-[#0F62FE] font-semibold hover:underline cursor-pointer">
                + Lưu {grill.targetTempC}°C
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {grill.favorites.map((fav) => (
                <button
                  key={fav}
                  type="button"
                  onClick={() => sendGrillCommand('set_target_temp', { targetTempC: fav }, 'grill_heater')}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {fav}°C
                </button>
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <label htmlFor="max-temp" className="text-xs text-slate-500 shrink-0">Ngưỡng quá nhiệt (°C)</label>
            <input
              id="max-temp"
              type="number"
              inputMode="numeric"
              value={maxLimitInput}
              onChange={(e) => setMaxLimitInput(e.target.value)}
              className="w-20 h-10 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B111A] text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => sendGrillCommand('set_max_temp', { maxTempLimitC: Number(maxLimitInput) }, 'grill_alert')}
              className="h-10 px-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              Cập nhật
            </button>
          </div>
        </div>

        <div className={`${card} space-y-3 lg:col-span-2`}>
          <h2 className="text-sm font-bold flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-500" /> Chế độ nướng
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PRESETS.map((p) => {
              const active = grill.presetMode === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => sendGrillCommand('select_preset', { preset: p.id }, 'grill_heater')}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    active ? 'border-[#0F62FE] bg-blue-50/70 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{p.label}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-[#0F62FE]" />}
                  </div>
                  {p.id === 'custom' ? (
                    <div className="mt-1 text-[11px] text-slate-500">Tự chọn nhiệt độ, thời gian, quạt và tốc độ quay</div>
                  ) : (
                    <dl className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                      <dt className="sr-only">Nhiệt độ</dt><dd>{p.temp}°C</dd>
                      <dt className="sr-only">Thời gian</dt><dd>{p.mins} phút</dd>
                      <dt className="sr-only">Quạt</dt><dd>Quạt {p.fan}%</dd>
                      <dt className="sr-only">Quay</dt><dd>{p.rotate ? `Quay ${p.rpm} vòng/phút` : 'Không quay'}</dd>
                    </dl>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500">Chọn chế độ sẽ nạp nhiệt độ, thời gian, tốc độ quạt và tốc độ quay đề xuất. Bấm “Bắt đầu nướng” để chạy.</p>
        </div>
      </div>

      {/* 5. TASK THIẾT BỊ */}
      <div className={`${card} space-y-3`}>
        <h2 className="text-sm font-bold">Task điều khiển thiết bị (mỗi Task một bộ phận)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {grillTasks.map((t) => (
            <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B111A] border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#0F62FE] dark:text-blue-400">{t.code}</span>
                  <span className={`text-xs font-semibold text-right ${t.enabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>{t.statusText}</span>
                </div>
                <div className="text-sm font-bold mt-1">{t.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{t.componentName}</div>
              </div>
              {t.id === 'grill_temp_sensor' && (
                <button
                  type="button"
                  onClick={() => sendGrillCommand('toggle_sensor_fault', { healthy: !grill.sensorHealthy }, t.id)}
                  className="self-end h-9 px-3 rounded-lg border border-amber-300 dark:border-amber-800 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer"
                >
                  {grill.sensorHealthy ? 'Mô phỏng lỗi cảm biến' : 'Khôi phục cảm biến'}
                </button>
              )}
              {t.id === 'grill_estop' && (
                <button
                  type="button"
                  onClick={() => sendGrillCommand('emergency_stop', {}, 'grill_alert')}
                  className="self-end h-9 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" /> Dừng ngay
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Xác nhận trước khi kích hoạt bếp từ xa */}
      {showHeatConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="grill-confirm-title">
          <div className="max-w-md w-full bg-white dark:bg-[#131C2A] border border-orange-300 dark:border-orange-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="grill-confirm-title" className="text-base font-bold">Xác nhận kích hoạt bếp từ xa</h3>
                <p className="text-xs text-slate-500">Bếp than đang có lửa — kiểm tra an toàn trước khi chạy</p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900 text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <p>• Nhiệt độ mục tiêu: <strong className="font-mono">{grill.targetTempC}°C</strong> (ngưỡng quá nhiệt <strong className="font-mono">{grill.maxTempLimitC}°C</strong>)</p>
              <p>• Cảm biến nhiệt K-Type: {grill.sensorHealthy ? 'Hoạt động bình thường' : 'LỖI'}</p>
              <p>• Có người trông bếp, khu vực thông thoáng, không có vật dễ cháy quanh bếp.</p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowHeatConfirm(false)} className="h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer">
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowHeatConfirm(false);
                  sendGrillCommand('start_grill', { targetTempC: grill.targetTempC }, 'grill_heater', true);
                }}
                className="h-11 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
              >
                Xác nhận bắt đầu nướng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
