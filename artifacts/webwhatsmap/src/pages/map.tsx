import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useListRooms, useListGossipRooms, useCreateGossipRoom, Room } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { AvatarBubble } from '@/components/AvatarBubble';
import { LogOut, Plus, Users, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

// Room type → emoji icon + Portuguese label + green shade
const ROOM_META: Record<string, { emoji: string; label: string; bg: string; glow: string }> = {
  bar:         { emoji: '🍺', label: 'Boteco', bg: '#00c85115', glow: '#00c851' },
  living_room: { emoji: '🛋️', label: 'Sala', bg: '#34c75915', glow: '#34c759' },
  cinema:      { emoji: '🎬', label: 'Cinema', bg: '#1eff7a15', glow: '#1eff7a' },
  beach:       { emoji: '🏖️', label: 'Praia', bg: '#00e5ff15', glow: '#00e5ff' },
  park:        { emoji: '🌳', label: 'Parque', bg: '#4cd96415', glow: '#4cd964' },
  dance_floor: { emoji: '🪩', label: 'Pista', bg: '#00c85120', glow: '#00c851' },
  default:     { emoji: '🏠', label: 'Local', bg: '#00c85112', glow: '#00c851' },
};

export default function NeighborhoodMap() {
  const [, setLocation] = useLocation();
  const { currentUser, setCurrentUser, onlineUsers, presenceMap, socket } = useAppContext();
  const { data: rooms = [], isLoading } = useListRooms();
  const { data: gossipRooms = [], refetch: refetchGossip } = useListGossipRooms();
  const createGossipRoom = useCreateGossipRoom();
  const { toast } = useToast();

  const [gossipName, setGossipName] = useState('');
  const [gossipOpen, setGossipOpen] = useState(false);

  useEffect(() => {
    if (!currentUser) { setLocation('/'); return; }
    if (!socket) return;

    socket.on('user-joined-room', (data: { userName: string; roomName: string }) => {
      toast({ title: '👋 Chegou alguém!', description: `${data.userName} entrou em ${data.roomName}` });
    });
    socket.on('entry-approved', (data: { roomId: number }) => {
      toast({ title: '✅ Entrada liberada!', description: 'O anfitrião te deixou entrar.' });
      setLocation(`/room/${data.roomId}`);
    });
    socket.on('entry-rejected', () => {
      toast({ title: '🚫 Entrada negada', description: 'O anfitrião não deixou você entrar.', variant: 'destructive' });
    });

    return () => {
      socket.off('user-joined-room');
      socket.off('entry-approved');
      socket.off('entry-rejected');
    };
  }, [currentUser, socket, toast, setLocation]);

  const handleRoomClick = (room: Room) => {
    if (!currentUser || !socket) return;
    if (room.requiresApproval && (room.userCount ?? 0) > 0) {
      toast({ title: '🚪 Batendo na porta...', description: `Pedindo permissão para entrar em ${room.name}` });
      socket.emit('request-entry', { userId: currentUser.id, roomId: room.id });
    } else {
      socket.emit('join-room', { userId: currentUser.id, roomId: room.id });
      setLocation(`/room/${room.id}`);
    }
  };

  const handleCreateGossip = () => {
    if (!gossipName.trim() || !currentUser) return;
    createGossipRoom.mutate({
      data: { name: gossipName, creatorId: currentUser.id, memberIds: [currentUser.id] }
    }, {
      onSuccess: (r) => { refetchGossip(); setGossipOpen(false); setLocation(`/gossip/${r.id}`); }
    });
  };

  const usersByRoom = useMemo(() => {
    const map: Record<number, typeof onlineUsers> = {};
    onlineUsers.forEach(u => {
      const rid = presenceMap[u.id];
      if (rid) { if (!map[rid]) map[rid] = []; map[rid].push(u); }
    });
    return map;
  }, [onlineUsers, presenceMap]);

  const wandering = onlineUsers.filter(u => !presenceMap[u.id]);
  const myGossip = gossipRooms.filter(r => currentUser && r.memberIds.includes(currentUser.id));

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-[#00c851] text-xl font-bold animate-pulse">Carregando o bairro...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(0,200,81,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,200,81,0.06) 1px, transparent 1px)',
        backgroundSize: '60px 60px'
      }} />
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#00c851] to-transparent opacity-60" />

      {/* Top bar */}
      <div className="relative z-20 flex items-center justify-between px-6 py-4 bg-black/40 backdrop-blur-xl border-b border-[#00c851]/10">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🗺️</span>
          <div>
            <h1 className="text-white font-black text-lg leading-none" style={{ textShadow: '0 0 15px #00c85180' }}>
              WebWhatsMap
            </h1>
            <p className="text-[#00c851]/60 text-xs">Bairro Virtual</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Online count */}
          <div className="flex items-center gap-2 bg-[#00c851]/10 border border-[#00c851]/20 rounded-full px-3 py-1.5">
            <div className="w-2 h-2 rounded-full bg-[#00c851] animate-pulse" />
            <span className="text-[#00c851] text-xs font-bold">{onlineUsers.length} online</span>
          </div>

          {/* Current user avatar */}
          {currentUser && <AvatarBubble user={currentUser} size="sm" onClick={() => setLocation(`/profile/${currentUser.id}`)} />}

          <Button variant="ghost" size="icon" className="text-white/40 hover:text-red-400 hover:bg-red-400/10 rounded-full"
            onClick={() => { setCurrentUser(null); setLocation('/'); }}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="relative z-10 flex gap-0 h-[calc(100vh-65px)]">

        {/* Main map area */}
        <div className="flex-1 p-6 overflow-y-auto">

          {/* Section: Lugares do Bairro */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-1 h-6 rounded-full bg-[#00c851]" />
              <h2 className="text-white font-black text-xl">Lugares do Bairro</h2>
              <div className="flex-1 h-px bg-[#00c851]/10" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {rooms.map(room => {
                const meta = ROOM_META[room.type] || ROOM_META.default;
                const occupants = usersByRoom[room.id] || [];

                return (
                  <button
                    key={room.id}
                    onClick={() => handleRoomClick(room)}
                    className="group relative flex flex-col items-center p-5 rounded-3xl border transition-all duration-300 hover:scale-105 active:scale-95 text-left"
                    style={{
                      background: meta.bg,
                      borderColor: `${meta.glow}30`,
                      boxShadow: `0 4px 20px ${meta.glow}10`,
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 40px ${meta.glow}40, 0 0 0 1px ${meta.glow}60`;
                      (e.currentTarget as HTMLElement).style.borderColor = `${meta.glow}60`;
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.boxShadow = `0 4px 20px ${meta.glow}10`;
                      (e.currentTarget as HTMLElement).style.borderColor = `${meta.glow}30`;
                    }}
                  >
                    {/* Lock badge */}
                    {room.requiresApproval && (
                      <div className="absolute top-3 right-3 text-xs bg-red-500/20 border border-red-500/40 text-red-400 rounded-full w-5 h-5 flex items-center justify-center">
                        🔒
                      </div>
                    )}

                    {/* Big building emoji */}
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3 transition-all duration-300 group-hover:scale-110"
                      style={{
                        background: `${meta.glow}18`,
                        border: `2px solid ${meta.glow}40`,
                        boxShadow: `0 0 20px ${meta.glow}20`,
                      }}
                    >
                      <span className="text-3xl">{meta.emoji}</span>
                    </div>

                    {/* Name */}
                    <p className="font-black text-sm text-white text-center leading-tight mb-1"
                       style={{ textShadow: `0 0 8px ${meta.glow}60` }}>
                      {room.name}
                    </p>
                    <p className="text-[10px] font-medium mb-3"
                       style={{ color: `${meta.glow}90` }}>
                      {meta.label}
                    </p>

                    {/* Occupants */}
                    {occupants.length > 0 ? (
                      <div className="flex items-center gap-1">
                        <div className="flex -space-x-2">
                          {occupants.slice(0, 3).map(u => (
                            <div key={u.id} className="w-6 h-6 rounded-full border-2 border-[#0a0a0f] overflow-hidden">
                              <img src={u.avatarConfig ? `https://api.dicebear.com/9.x/${u.avatarConfig.avatarStyle || 'notionists'}/svg?seed=${u.id}&backgroundColor=0d0d14` : ''} alt="" className="w-full h-full object-cover bg-[#0d0d14]" />
                            </div>
                          ))}
                        </div>
                        <span className="text-[10px] font-bold ml-1" style={{ color: meta.glow }}>
                          {occupants.length} aqui
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-white/20">
                        <span className="text-[10px]">Vazio</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section: Sala de Fofoca */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-1 h-6 rounded-full bg-purple-500" />
              <h2 className="text-white font-black text-xl">🤫 Sala de Fofoca</h2>
              <div className="flex-1 h-px bg-purple-500/10" />

              <Dialog open={gossipOpen} onOpenChange={setGossipOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="rounded-full gap-1 text-xs font-bold bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30">
                    <Plus className="w-3 h-3" /> Nova Fofoca
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#0d0d14] border-purple-500/30 rounded-3xl">
                  <DialogHeader>
                    <DialogTitle className="text-white">👁️ Criar Sala Secreta</DialogTitle>
                  </DialogHeader>
                  <Input
                    value={gossipName}
                    onChange={e => setGossipName(e.target.value)}
                    placeholder="Nome da fofoca..."
                    className="bg-white/5 border-white/15 text-white rounded-2xl"
                  />
                  <Button onClick={handleCreateGossip} className="rounded-2xl bg-purple-500 hover:bg-purple-600 font-bold" disabled={createGossipRoom.isPending}>
                    {createGossipRoom.isPending ? 'Criando...' : '🤫 Criar'}
                  </Button>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {myGossip.length === 0 && (
                <div className="col-span-full py-8 text-center text-white/20 text-sm">
                  Nenhuma fofoca rolando... ainda 👀
                </div>
              )}
              {myGossip.map(gr => (
                <button
                  key={gr.id}
                  onClick={() => setLocation(`/gossip/${gr.id}`)}
                  className="group flex flex-col items-center p-5 rounded-3xl border border-purple-500/20 bg-purple-500/8 hover:bg-purple-500/15 hover:border-purple-500/40 transition-all duration-300 hover:scale-105"
                >
                  <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mb-3 text-3xl group-hover:scale-110 transition-transform">
                    👁️
                  </div>
                  <p className="font-black text-sm text-white text-center">{gr.name}</p>
                  <p className="text-[10px] text-purple-400 mt-1">{gr.memberIds.length} membros</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right sidebar: online users */}
        <div className="w-64 bg-black/30 border-l border-[#00c851]/10 backdrop-blur-xl flex flex-col p-4 overflow-y-auto">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-[#00c851]" />
            <span className="text-white/80 font-bold text-sm">Pessoal Online</span>
          </div>

          {/* Wandering users */}
          {wandering.length > 0 && (
            <div className="mb-4">
              <p className="text-white/30 text-[10px] uppercase tracking-widest mb-3">Na rua</p>
              <div className="space-y-2">
                {wandering.map(u => (
                  <button
                    key={u.id}
                    onClick={() => setLocation(`/profile/${u.id}`)}
                    className="w-full flex items-center gap-2 p-2 rounded-2xl hover:bg-white/5 transition-all text-left"
                  >
                    <AvatarBubble user={u} size="sm" />
                    <span className="text-white/70 text-xs font-medium truncate">{u.displayName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Users in rooms */}
          {rooms.filter(r => (usersByRoom[r.id] || []).length > 0).map(room => {
            const meta = ROOM_META[room.type] || ROOM_META.default;
            const occupants = usersByRoom[room.id] || [];
            return (
              <div key={room.id} className="mb-4">
                <p className="text-[10px] uppercase tracking-widest mb-2 font-bold" style={{ color: `${meta.glow}80` }}>
                  {meta.emoji} {room.name}
                </p>
                <div className="space-y-2">
                  {occupants.map(u => (
                    <button
                      key={u.id}
                      onClick={() => setLocation(`/profile/${u.id}`)}
                      className="w-full flex items-center gap-2 p-2 rounded-2xl hover:bg-white/5 transition-all text-left"
                    >
                      <AvatarBubble user={u} size="sm" />
                      <span className="text-white/70 text-xs font-medium truncate">{u.displayName}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          {onlineUsers.length === 0 && (
            <div className="text-center text-white/20 text-xs pt-8">
              Ninguém online ainda...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
