import React from 'react';
import { Globe, Mic, MicOff, Radio, User, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import type { VoiceBotState } from '../types';

export type OrbState = 'idle' | 'listening' | 'processing' | 'speaking';

const ORB: Record<OrbState, { label: string; core: string; ring: string; text: string; hint: string }> = {
  idle: {
    label: 'Đang chờ',
    core: 'from-[#3B82F6] to-[#0F62FE]',
    ring: 'border-[#0F62FE]/30',
    text: 'text-[#0F62FE] dark:text-blue-300',
    hint: 'Bấm “Bắt đầu nói” hoặc nhập câu hỏi để trò chuyện.',
  },
  listening: {
    label: 'Đang nghe',
    core: 'from-red-400 to-red-600',
    ring: 'border-red-500/40',
    text: 'text-red-600 dark:text-red-400',
    hint: 'Hãy nói câu hỏi của bạn, bấm “Dừng thu âm” khi nói xong.',
  },
  processing: {
    label: 'Đang xử lý',
    core: 'from-violet-400 to-violet-700',
    ring: 'border-violet-500/40',
    text: 'text-violet-600 dark:text-violet-300',
    hint: 'Trợ lý đang hiểu câu hỏi và chuẩn bị câu trả lời.',
  },
  speaking: {
    label: 'Đang nói',
    core: 'from-[#3B82F6] to-[#0F62FE]',
    ring: 'border-[#0F62FE]/40',
    text: 'text-[#0F62FE] dark:text-blue-300',
    hint: 'Bấm “Ngắt câu trả lời” để dừng lại.',
  },
};

/** Hình tròn trung tâm thể hiện trạng thái Bot, có hiệu ứng sóng âm khi Bot đang nói. */
export const VoiceOrb: React.FC<{ state: OrbState }> = ({ state }) => {
  const cfg = ORB[state];
  const animated = state === 'speaking' || state === 'listening';
  return (
    <div className="relative w-44 h-44 mx-auto flex items-center justify-center" aria-hidden="true">
      {animated &&
        [0, 1, 2].map((i) => (
          <span
            key={i}
            className={`orb-wave absolute inset-0 rounded-full border-2 ${cfg.ring}`}
            style={{ animationDelay: `${i * 0.5}s` }}
          />
        ))}
      {state === 'processing' && <span className={`absolute inset-3 rounded-full border-4 border-dashed ${cfg.ring} animate-spin [animation-duration:3s]`} />}
      <span className={`absolute inset-6 rounded-full border ${cfg.ring}`} />
      <div className={`relative w-24 h-24 rounded-full bg-gradient-to-br ${cfg.core} shadow-lg flex items-center justify-center gap-1`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`w-1.5 rounded-full bg-white/90 ${state === 'speaking' ? 'orb-bar' : ''}`}
            style={{
              height: state === 'speaking' ? undefined : `${[10, 18, 26, 18, 10][i]}px`,
              animationDelay: `${i * 0.12}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const VoiceStatusPanel: React.FC<{ voicebot: VoiceBotState; orbState: OrbState }> = ({ voicebot, orbState }) => {
  const cfg = ORB[orbState];
  const rows: Array<{ label: string; value: string; icon: React.ReactNode; tone?: string }> = [
    {
      label: 'Bot',
      value: voicebot.online ? 'Trực tuyến' : 'Ngoại tuyến',
      icon: voicebot.online ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />,
      tone: voicebot.online ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600',
    },
    {
      label: 'Micro',
      value: voicebot.micEnabled ? 'Đang bật' : 'Đang tắt',
      icon: voicebot.micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />,
      tone: voicebot.micEnabled ? '' : 'text-slate-500',
    },
    {
      label: 'Loa',
      value: voicebot.speakerEnabled && !voicebot.muted ? 'Đang bật' : 'Đang tắt',
      icon: voicebot.speakerEnabled && !voicebot.muted ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />,
      tone: voicebot.speakerEnabled && !voicebot.muted ? '' : 'text-slate-500',
    },
    { label: 'Chất lượng kết nối', value: voicebot.connectionQuality, icon: <Radio className="w-4 h-4" /> },
    { label: 'Âm lượng', value: voicebot.muted ? 'Tắt tiếng' : `${voicebot.volume}%`, icon: <Volume2 className="w-4 h-4" /> },
    { label: 'Ngôn ngữ', value: voicebot.language === 'en' ? 'Tiếng Anh' : 'Tiếng Việt', icon: <Globe className="w-4 h-4" /> },
    {
      label: 'Giọng nói',
      value: `${voicebot.voiceGender === 'female' ? 'Nữ' : 'Nam'} · tốc độ ${voicebot.speechRate.toFixed(1)}x`,
      icon: <User className="w-4 h-4" />,
    },
  ];

  return (
    <div className="p-5 rounded-xl bg-white dark:bg-[#131C2A] border border-slate-200/80 dark:border-slate-800">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-bold">Trạng thái Bot</h2>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 ${cfg.text}`}>{cfg.label}</span>
      </div>
      <VoiceOrb state={orbState} />
      <div className={`text-center text-lg font-bold mt-1 ${cfg.text}`} aria-live="polite">
        {cfg.label}
      </div>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400 mb-4">{cfg.hint}</p>
      <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-3 py-2">
            <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              {r.icon}
              {r.label}
            </dt>
            <dd className={`font-semibold text-right truncate ${r.tone ?? ''}`}>{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
