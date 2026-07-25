import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useUpdateUser, AvatarConfig, AvatarConfigGender } from '@workspace/api-client-react';
import { getAvatarUrl, AVATAR_STYLES } from '@/lib/avatar';
import { Button } from '@/components/ui/button';
import { Wand2, ArrowRight, RefreshCw } from 'lucide-react';

const SKIN_TONES = [10, 30, 50, 70, 90];
const HAIR_COLORS = ['#1a1a1a', '#8B4513', '#FFD700', '#FF6347', '#FF1493', '#00BFFF', '#8B008B', '#FFFFFF'];
const FRAME_COLORS = ['#00c851', '#00e5ff', '#ff1493', '#ff9500', '#bf5af2', '#ff3b30', '#34c759', '#007aff'];

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function AvatarCreator() {
  const [, setLocation] = useLocation();
  const { currentUser, setCurrentUser } = useAppContext();
  const updateUser = useUpdateUser();

  const [config, setConfig] = useState<AvatarConfig>(currentUser?.avatarConfig || {
    skinTone: 50,
    hairStyle: 50,
    hairColor: '#1a1a1a',
    eyeStyle: 50,
    outfitColor: '#007aff',
    gender: 'other',
    accessories: [],
    avatarStyle: 'notionists',
    frameColor: '#00c851',
  });

  if (!currentUser) {
    setLocation('/');
    return null;
  }

  const randomize = () => {
    setConfig({
      skinTone: Math.floor(Math.random() * 100),
      hairStyle: Math.floor(Math.random() * 100),
      eyeStyle: Math.floor(Math.random() * 100),
      hairColor: randomItem(HAIR_COLORS),
      outfitColor: randomItem(FRAME_COLORS),
      frameColor: randomItem(FRAME_COLORS),
      gender: randomItem(['male', 'female', 'other'] as AvatarConfigGender[]),
      accessories: [],
      avatarStyle: randomItem(AVATAR_STYLES.map(s => s.id)) as any,
    });
  };

  const handleSave = () => {
    updateUser.mutate({ id: currentUser.id, data: { avatarConfig: config } }, {
      onSuccess: (updatedUser) => {
        setCurrentUser(updatedUser);
        setLocation('/map');
      }
    });
  };

  const previewUrl = getAvatarUrl(config);

  return (
    <div className="min-h-screen w-full bg-[#0a0a0f] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] rounded-full bg-[#00c851]/8 blur-[100px]" />
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'linear-gradient(#00c851 1px, transparent 1px), linear-gradient(90deg, #00c851 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <div className="relative z-10 w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black text-white mb-2" style={{ textShadow: '0 0 30px #00c85180' }}>
            Crie seu Avatar
          </h1>
          <p className="text-white/50 text-sm">É assim que o bairro vai te ver</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

          {/* Preview */}
          <div className="flex flex-col items-center gap-6 sticky top-8">
            <div
              className="w-52 h-52 rounded-full overflow-hidden transition-all duration-500"
              style={{
                border: `4px solid ${config.frameColor}`,
                boxShadow: `0 0 0 8px ${config.frameColor}20, 0 0 60px ${config.frameColor}50`,
                background: '#0d0d14',
              }}
            >
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={randomize}
                className="border-white/20 text-white hover:bg-white/10 rounded-2xl gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Aleatório
              </Button>
              <Button
                onClick={handleSave}
                disabled={updateUser.isPending}
                className="rounded-2xl gap-2 font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #00c851, #00a844)', boxShadow: '0 0 20px #00c85140' }}
              >
                {updateUser.isPending ? 'Salvando...' : (<><ArrowRight className="w-4 h-4" /> Entrar no Bairro</>)}
              </Button>
            </div>
          </div>

          {/* Controls */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-6">

            {/* Style */}
            <div>
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">Estilo do Avatar</p>
              <div className="grid grid-cols-5 gap-2">
                {AVATAR_STYLES.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setConfig({ ...config, avatarStyle: s.id as any })}
                    className="flex flex-col items-center gap-1 p-2 rounded-2xl border transition-all text-xs"
                    style={{
                      borderColor: config.avatarStyle === s.id ? '#00c851' : 'rgba(255,255,255,0.1)',
                      background: config.avatarStyle === s.id ? '#00c85115' : 'transparent',
                      color: config.avatarStyle === s.id ? '#00c851' : 'rgba(255,255,255,0.5)',
                      boxShadow: config.avatarStyle === s.id ? '0 0 15px #00c85130' : 'none',
                    }}
                  >
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-[#0d0d14]">
                      <img src={getAvatarUrl({ ...config, avatarStyle: s.id as any })} alt={s.label} className="w-full h-full object-cover" />
                    </div>
                    <span className="font-medium">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Gender */}
            <div>
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">Identidade</p>
              <div className="flex gap-2">
                {[
                  { val: 'male', label: '♂️ Homem' },
                  { val: 'female', label: '♀️ Mulher' },
                  { val: 'other', label: '⚧️ Outro' },
                ].map(g => (
                  <button
                    key={g.val}
                    onClick={() => setConfig({ ...config, gender: g.val as AvatarConfigGender })}
                    className="flex-1 py-2 px-3 rounded-2xl text-sm font-semibold transition-all border"
                    style={{
                      borderColor: config.gender === g.val ? '#00c851' : 'rgba(255,255,255,0.1)',
                      background: config.gender === g.val ? '#00c85120' : 'rgba(255,255,255,0.05)',
                      color: config.gender === g.val ? '#00c851' : 'rgba(255,255,255,0.5)',
                    }}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Hair Color */}
            <div>
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">Cor do Cabelo</p>
              <div className="flex gap-2 flex-wrap">
                {HAIR_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setConfig({ ...config, hairColor: c })}
                    className="w-9 h-9 rounded-full transition-all"
                    style={{
                      backgroundColor: c,
                      border: config.hairColor === c ? `3px solid white` : '3px solid transparent',
                      boxShadow: config.hairColor === c ? `0 0 12px ${c}80` : 'none',
                      transform: config.hairColor === c ? 'scale(1.2)' : 'scale(1)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Frame Color */}
            <div>
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">Cor do Anel</p>
              <div className="flex gap-2 flex-wrap">
                {FRAME_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setConfig({ ...config, frameColor: c })}
                    className="w-9 h-9 rounded-full transition-all"
                    style={{
                      backgroundColor: c,
                      border: config.frameColor === c ? `3px solid white` : '3px solid transparent',
                      boxShadow: config.frameColor === c ? `0 0 15px ${c}90` : 'none',
                      transform: config.frameColor === c ? 'scale(1.2)' : 'scale(1)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Skin Tone */}
            <div>
              <p className="text-white/70 text-xs font-bold uppercase tracking-widest mb-3">Tom de Pele</p>
              <div className="flex gap-2">
                {SKIN_TONES.map(t => (
                  <button
                    key={t}
                    onClick={() => setConfig({ ...config, skinTone: t })}
                    className="w-10 h-10 rounded-full transition-all"
                    style={{
                      background: `hsl(${30 - t * 0.1}, ${70 - t * 0.3}%, ${90 - t * 0.5}%)`,
                      border: config.skinTone === t ? '3px solid white' : '3px solid transparent',
                      transform: config.skinTone === t ? 'scale(1.2)' : 'scale(1)',
                    }}
                  />
                ))}
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
