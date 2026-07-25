import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useLocation, useParams } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import {
  useListRooms,
  useGetRoomMessages,
  useGetRoomUsers,
  useGetMusicQueue,
  useListEntryRequests,
  Message,
  User,
  MusicQueue,
  EntryRequest,
} from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Music, Send, Check, X, ThumbsUp, Beer, Disc3, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

// WhatsApp emoji groups
const EMOJI_GROUPS = [
  ['😀','😂','🤣','😅','😊','😍','🥰','😘','😎','🤩','🥳','🤗','😏','😬','🤭','😱','🙈','💀','🤡','👻'],
  ['❤️','🔥','✨','💫','⭐','🌟','💯','🎉','🎊','🎈','🍻','🥂','🍺','🍾','🎵','🎶','🎸','🎤','🎧','🪩'],
  ['👍','👎','🙌','👏','🤝','✌️','🤞','🫶','💪','🤜','🎯','🏆','🥇','💃','🕺','🤸','🫡','💅','🙏','😤'],
];

// Paredão wallpaper: dark concert/sound system vibe
const PAREDAO_BG = `
  radial-gradient(ellipse at top, rgba(0,200,81,0.12) 0%, transparent 50%),
  radial-gradient(ellipse at bottom, rgba(0,0,0,0.8) 0%, transparent 70%),
  linear-gradient(180deg, #050a08 0%, #0a0f0a 100%)
`;

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = parseInt(id || '0');
  const [, setLocation] = useLocation();
  const { currentUser, socket, onlineUsers, presenceMap } = useAppContext();
  const { toast } = useToast();

  const { data: rooms = [] } = useListRooms();
  const { data: initialMessages = [] } = useGetRoomMessages(roomId, { query: { enabled: !!roomId } });
  const { data: initialMusicQueue } = useGetMusicQueue(roomId, { query: { enabled: !!roomId } });
  const room = rooms.find(r => r.id === roomId);
  const { data: initialEntryRequests = [] } = useListEntryRequests(roomId, { query: { enabled: !!roomId && !!room?.requiresApproval } });

  const [messages, setMessages] = useState<Message[]>([]);
  const [msgInput, setMsgInput] = useState('');
  const [musicQueue, setMusicQueue] = useState<MusicQueue | null>(null);
  const [entryRequests, setEntryRequests] = useState<EntryRequest[]>([]);
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [emojiTab, setEmojiTab] = useState(0);
  const [drinkAnim, setDrinkAnim] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'chat' | 'music' | 'people'>('chat');
  const [musicOpen, setMusicOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (initialMessages.length > 0) setMessages(initialMessages); }, [initialMessages]);
  useEffect(() => { if (initialMusicQueue) setMusicQueue(initialMusicQueue); }, [initialMusicQueue]);
  useEffect(() => {
    if (initialEntryRequests.length > 0)
      setEntryRequests(initialEntryRequests.filter(r => r.status === 'pending'));
  }, [initialEntryRequests]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  useEffect(() => {
    if (!currentUser || !socket || !room) return;
    socket.emit('join-room', { userId: currentUser.id, roomId });

    socket.on('room-message', (msg: Message) => {
      if (msg.roomId === roomId) setMessages(prev => [...prev, msg]);
    });
    socket.on('music-queue-updated', (data: { roomId: number; queue: MusicQueue }) => {
      if (data.roomId === roomId) setMusicQueue(data.queue);
    });
    socket.on('entry-request-received', (request: EntryRequest) => {
      if (request.roomId === roomId) {
        setEntryRequests(prev => [...prev, request]);
        toast({ title: '🚪 Alguém quer entrar!', description: `${request.userName} está batendo na porta.` });
      }
    });
    return () => {
      socket.emit('leave-room', { userId: currentUser.id, roomId });
      socket.off('room-message');
      socket.off('music-queue-updated');
      socket.off('entry-request-received');
    };
  }, [currentUser, socket, roomId, room, toast]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim() || !socket || !currentUser) return;
    socket.emit('room-message', { roomId, userId: currentUser.id, content: msgInput.trim() });
    setMsgInput('');
    setShowEmoji(false);
  };

  const requestSong = () => {
    if (!songTitle.trim() || !socket || !currentUser) return;
    socket.emit('request-music', { roomId, userId: currentUser.id, songTitle, songArtist });
    toast({ title: '🎵 Música pedida!', description: `${songTitle} entrou na fila.` });
    setSongTitle(''); setSongArtist(''); setMusicOpen(false);
  };

  const voteSong = (songId: number) => {
    if (!socket || !currentUser) return;
    socket.emit('vote-music', { roomId, songId, userId: currentUser.id });
  };

  const approveEntry = (requestId: number, userId: number) => {
    socket?.emit('approve-entry', { requestId, roomId, userId });
    setEntryRequests(prev => prev.filter(r => r.id !== requestId));
  };

  const rejectEntry = (requestId: number, userId: number) => {
    socket?.emit('reject-entry', { requestId, roomId, userId });
    setEntryRequests(prev => prev.filter(r => r.id !== requestId));
  };

  const handleDrink = () => {
    const drinks = ['🍺', '🥂', '🍻', '🍾', '🫗'];
    const id = Date.now().toString();
    const emoji = drinks[Math.floor(Math.random() * drinks.length)];
    setDrinkAnim(prev => [...prev, id]);
    setTimeout(() => setDrinkAnim(prev => prev.filter(x => x !== id)), 2000);
    toast({ title: `${emoji} Saúde!`, description: 'Brindando com o bairro inteiro! 🥳' });
  };

  const insertEmoji = (emoji: string) => {
    setMsgInput(prev => prev + emoji);
  };

  if (!currentUser) { setLocation('/'); return null; }
  if (!room) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white/50 animate-pulse">
      Carregando sala...
    </div>
  );

  const isBar = room.type === 'bar' || room.type === 'dance_floor';
  const occupants = onlineUsers.filter(u => presenceMap[u.id] === roomId);

  return (
    <div
      className="min-h-[100dvh] w-full flex flex-col relative overflow-hidden"
      style={{ background: isBar ? PAREDAO_BG : 'linear-gradient(180deg, #0a0a0f 0%, #050508 100%)' }}
    >
      {/* Paredão background decoration for bar */}
      {isBar && (
        <>
          {/* Speaker grid decoration */}
          <div className="absolute inset-0 pointer-events-none opacity-5" style={{
            backgroundImage: 'radial-gradient(circle, #00c851 1px, transparent 1px)',
            backgroundSize: '20px 20px'
          }} />
          {/* Stage lights */}
          {[0, 1, 2].map(i => (
            <div key={i} className="absolute top-0 pointer-events-none"
              style={{
                left: `${20 + i * 30}%`,
                width: '200px',
                height: '400px',
                background: `linear-gradient(180deg, ${['#00c85130','#1eff7a25','#00e5ff20'][i]} 0%, transparent 80%)`,
                transform: `rotate(${[-15,0,15][i]}deg)`,
                transformOrigin: 'top center',
                filter: 'blur(20px)',
              }}
            />
          ))}
        </>
      )}

      {/* Floating drink animations */}
      {drinkAnim.map(id => (
        <div key={id} className="absolute bottom-20 left-1/2 text-4xl pointer-events-none z-50 animate-bounce"
          style={{ animation: 'flyUp 2s ease-out forwards', left: `${30 + Math.random() * 40}%` }}>
          🍺
        </div>
      ))}

      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3 border-b z-20 flex-shrink-0"
        style={{
          background: isBar ? 'rgba(5,10,8,0.95)' : 'rgba(10,10,15,0.95)',
          borderColor: isBar ? 'rgba(0,200,81,0.15)' : 'rgba(255,255,255,0.08)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Button variant="ghost" size="icon" onClick={() => setLocation('/map')}
          className="text-white/60 hover:text-white hover:bg-white/10 rounded-full flex-shrink-0">
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <div
          className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl flex-shrink-0"
          style={{
            background: isBar ? 'rgba(0,200,81,0.15)' : 'rgba(255,255,255,0.08)',
            border: isBar ? '1px solid rgba(0,200,81,0.30)' : '1px solid rgba(255,255,255,0.10)',
            boxShadow: isBar ? '0 0 20px rgba(0,200,81,0.20)' : 'none',
          }}
        >
          {room.emoji}
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="text-white font-black text-base leading-none truncate"
            style={{ textShadow: isBar ? '0 0 10px rgba(0,200,81,0.5)' : 'none' }}>
            {room.name}
          </h1>
          <p className="text-xs mt-0.5" style={{ color: isBar ? 'rgba(0,200,81,0.6)' : 'rgba(255,255,255,0.35)' }}>
            {occupants.length} pessoa{occupants.length !== 1 ? 's' : ''} aqui
          </p>
        </div>

        {/* Entry approval badges */}
        {entryRequests.length > 0 && (
          <div className="flex items-center gap-1 bg-amber-500/20 border border-amber-500/30 rounded-full px-2 py-1">
            <span className="text-amber-400 text-xs font-bold">{entryRequests.length} na porta</span>
          </div>
        )}

        {/* Now playing mini-badge */}
        {musicQueue?.nowPlaying && (
          <div className="hidden sm:flex items-center gap-2 bg-[#00c851]/10 border border-[#00c851]/20 rounded-full px-3 py-1.5 max-w-[200px]">
            <Disc3 className="w-3 h-3 text-[#00c851] animate-spin flex-shrink-0" style={{ animationDuration: '3s' }} />
            <span className="text-[#00c851] text-xs font-bold truncate">{musicQueue.nowPlaying.songTitle}</span>
          </div>
        )}
      </div>

      {/* Entry requests */}
      {entryRequests.length > 0 && (
        <div className="px-4 py-2 flex-shrink-0 space-y-2 bg-amber-500/5 border-b border-amber-500/15">
          {entryRequests.map(req => (
            <div key={req.id} className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/20 rounded-2xl px-4 py-2">
              <span className="text-sm text-amber-200 flex-1 font-medium">🚪 <strong>{req.userName}</strong> quer entrar</span>
              <button onClick={() => approveEntry(req.id, req.userId)}
                className="w-8 h-8 rounded-full bg-green-500/20 border border-green-500/40 flex items-center justify-center text-green-400 hover:bg-green-500/30 transition-all">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => rejectEntry(req.id, req.userId)}
                className="w-8 h-8 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 hover:bg-red-500/30 transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Mobile tabs */}
      <div className="flex border-b flex-shrink-0 sm:hidden"
        style={{ borderColor: isBar ? 'rgba(0,200,81,0.15)' : 'rgba(255,255,255,0.08)', background: isBar ? 'rgba(5,10,8,0.9)' : 'rgba(10,10,15,0.9)' }}>
        {[
          { key: 'chat', icon: '💬', label: 'Chat' },
          { key: 'music', icon: '🎵', label: 'Música' },
          { key: 'people', icon: '👥', label: 'Galera' },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key as any)}
            className="flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs font-bold transition-all"
            style={{ color: activeTab === t.key ? '#00c851' : 'rgba(255,255,255,0.3)', borderBottom: activeTab === t.key ? '2px solid #00c851' : '2px solid transparent' }}>
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">

        {/* Chat panel */}
        <div
          className={`flex flex-col flex-1 overflow-hidden ${activeTab !== 'chat' ? 'hidden sm:flex' : 'flex'}`}
          style={isBar ? {
            backgroundImage: `
              url("https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/280px-PNG_transparency_demonstration_1.png")`,
          } : {}}
        >
          {/* WhatsApp-style wallpaper for bar */}
          {isBar && (
            <div className="absolute inset-0 pointer-events-none z-0" style={{
              backgroundImage: `
                repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 35px,
                  rgba(0,200,81,0.03) 35px,
                  rgba(0,200,81,0.03) 70px
                ),
                radial-gradient(ellipse at center, rgba(0,200,81,0.04) 0%, transparent 70%)
              `
            }} />
          )}

          {/* Messages scroll area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2 relative z-10"
            style={{ paddingBottom: '8px' }}>

            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center pt-8 pb-4">
                <div className="text-4xl mb-3">{room.emoji}</div>
                <p className="text-white/30 text-sm">Ninguém falou ainda...</p>
                <p className="text-white/15 text-xs mt-1">Seja o primeiro! 🎤</p>
              </div>
            )}

            {messages.map((msg, i) => {
              const isMe = msg.userId === currentUser.id;
              const avatarUrl = getAvatarUrl(msg.avatarConfig);
              const showAvatar = !isMe && (i === 0 || messages[i - 1]?.userId !== msg.userId);
              const showName = !isMe && showAvatar;

              return (
                <div key={msg.id || i} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  {/* Avatar */}
                  {!isMe && (
                    <div className="w-8 h-8 flex-shrink-0">
                      {showAvatar ? (
                        <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10">
                          <img src={avatarUrl} alt={msg.userName} className="w-full h-full object-cover bg-[#0d0d14]" />
                        </div>
                      ) : null}
                    </div>
                  )}

                  <div className={`flex flex-col max-w-[75%] gap-0.5 ${isMe ? 'items-end' : 'items-start'}`}>
                    {showName && (
                      <span className="text-[10px] font-bold px-2"
                        style={{ color: isBar ? '#00c851cc' : '#ffffff60' }}>
                        {msg.userName}
                      </span>
                    )}
                    <div
                      className="px-3 py-2 text-sm leading-relaxed"
                      style={isMe ? {
                        background: isBar ? 'linear-gradient(135deg, #005c2e, #00873e)' : 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                        borderRadius: '18px 18px 4px 18px',
                        color: 'white',
                        boxShadow: isBar ? '0 2px 10px rgba(0,200,81,0.20)' : '0 2px 8px rgba(0,0,0,0.3)',
                      } : {
                        background: 'rgba(255,255,255,0.07)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '4px 18px 18px 18px',
                        color: 'rgba(255,255,255,0.90)',
                        backdropFilter: 'blur(10px)',
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Bar actions row */}
          {isBar && (
            <div className="flex gap-2 px-3 pb-2 relative z-10 flex-shrink-0">
              {/* Tomar Uma */}
              <button
                onClick={handleDrink}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all active:scale-95 hover:scale-105 flex-shrink-0"
                style={{
                  background: 'rgba(0,200,81,0.12)',
                  border: '1px solid rgba(0,200,81,0.25)',
                  color: '#00c851',
                  boxShadow: '0 0 12px rgba(0,200,81,0.10)',
                }}
              >
                <Beer className="w-3.5 h-3.5" /> Tomar Uma
              </button>

              {/* Pedir Música */}
              <Dialog open={musicOpen} onOpenChange={setMusicOpen}>
                <DialogTrigger asChild>
                  <button
                    className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all active:scale-95 hover:scale-105 flex-shrink-0"
                    style={{
                      background: 'rgba(0,200,81,0.12)',
                      border: '1px solid rgba(0,200,81,0.25)',
                      color: '#00c851',
                    }}
                  >
                    <Music className="w-3.5 h-3.5" /> Pedir Música
                  </button>
                </DialogTrigger>
                <DialogContent className="rounded-3xl border-[#00c851]/20 max-w-sm mx-4"
                  style={{ background: 'linear-gradient(180deg, #0a1a0e, #070f08)', color: 'white' }}>
                  <DialogHeader>
                    <DialogTitle className="text-white flex items-center gap-2">
                      <Disc3 className="w-5 h-5 text-[#00c851]" /> Pedir uma Música
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3">
                    <input
                      value={songTitle}
                      onChange={e => setSongTitle(e.target.value)}
                      placeholder="🎵 Nome da música..."
                      className="w-full bg-white/5 border border-[#00c851]/20 rounded-2xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[#00c851]/50"
                    />
                    <input
                      value={songArtist}
                      onChange={e => setSongArtist(e.target.value)}
                      placeholder="🎤 Artista (opcional)..."
                      className="w-full bg-white/5 border border-[#00c851]/20 rounded-2xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[#00c851]/50"
                    />
                    <Button
                      onClick={requestSong}
                      disabled={!songTitle.trim()}
                      className="w-full rounded-2xl font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #00c851, #00a844)', boxShadow: '0 0 20px rgba(0,200,81,0.30)' }}
                    >
                      🎵 Mandar na Fila!
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Bate-papo privado */}
              <button
                className="flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold transition-all active:scale-95 hover:scale-105 ml-auto flex-shrink-0"
                style={{
                  background: 'rgba(0,200,81,0.12)',
                  border: '1px solid rgba(0,200,81,0.25)',
                  color: '#00c851',
                }}
                onClick={() => toast({ title: '💬 Em breve!', description: 'Bate-papo privado chegando logo.' })}
              >
                💬 Conversar
              </button>
            </div>
          )}

          {/* Emoji picker */}
          {showEmoji && (
            <div className="flex-shrink-0 border-t z-10"
              style={{ borderColor: isBar ? 'rgba(0,200,81,0.15)' : 'rgba(255,255,255,0.08)', background: isBar ? 'rgba(5,10,8,0.97)' : 'rgba(10,10,15,0.97)' }}>
              <div className="flex border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                {['😀', '❤️', '👍'].map((icon, idx) => (
                  <button key={idx} onClick={() => setEmojiTab(idx)}
                    className="flex-1 py-2 text-lg transition-all"
                    style={{ opacity: emojiTab === idx ? 1 : 0.4, borderBottom: emojiTab === idx ? `2px solid ${isBar ? '#00c851' : '#2563eb'}` : '2px solid transparent' }}>
                    {icon}
                  </button>
                ))}
              </div>
              <div className="p-3 flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {EMOJI_GROUPS[emojiTab].map(e => (
                  <button key={e} onClick={() => insertEmoji(e)}
                    className="text-2xl hover:scale-125 transition-transform active:scale-90 leading-none">
                    {e}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input bar — WhatsApp style */}
          <div className="flex-shrink-0 px-3 py-3 flex items-center gap-2 z-10"
            style={{ background: isBar ? 'rgba(5,10,8,0.95)' : 'rgba(10,10,15,0.95)', borderTop: `1px solid ${isBar ? 'rgba(0,200,81,0.12)' : 'rgba(255,255,255,0.06)'}` }}>
            {/* Emoji button */}
            <button onClick={() => setShowEmoji(!showEmoji)}
              className="text-2xl flex-shrink-0 hover:scale-110 transition-transform active:scale-90">
              😊
            </button>

            <form onSubmit={sendMessage} className="flex-1 flex items-center gap-2">
              <input
                value={msgInput}
                onChange={e => setMsgInput(e.target.value)}
                placeholder="Mensagem..."
                className="flex-1 rounded-full px-4 py-2.5 text-sm text-white focus:outline-none"
                style={{
                  background: isBar ? 'rgba(0,200,81,0.08)' : 'rgba(255,255,255,0.07)',
                  border: `1px solid ${isBar ? 'rgba(0,200,81,0.20)' : 'rgba(255,255,255,0.10)'}`,
                }}
              />
              <button type="submit" disabled={!msgInput.trim()}
                className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90 disabled:opacity-30"
                style={{
                  background: msgInput.trim() ? (isBar ? 'linear-gradient(135deg,#00c851,#00a844)' : 'linear-gradient(135deg,#2563eb,#1d4ed8)') : 'rgba(255,255,255,0.08)',
                  boxShadow: msgInput.trim() ? `0 0 15px ${isBar ? 'rgba(0,200,81,0.35)' : 'rgba(37,99,235,0.35)'}` : 'none',
                }}>
                <Send className="w-4 h-4 text-white ml-0.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Music + People sidebar (desktop) / full tab (mobile) */}
        <div className={`flex-col w-72 border-l overflow-hidden flex-shrink-0
          ${activeTab === 'chat' ? 'hidden sm:flex' : activeTab !== 'chat' ? 'flex w-full sm:w-72' : 'hidden'}`}
          style={{
            borderColor: isBar ? 'rgba(0,200,81,0.10)' : 'rgba(255,255,255,0.06)',
            background: isBar ? 'rgba(5,10,8,0.95)' : 'rgba(10,10,15,0.95)',
          }}>

          {/* Mobile tab: Music */}
          <div className={activeTab === 'music' || true ? '' : 'hidden'}>
            {isBar && (
              <div className="p-4 border-b" style={{ borderColor: 'rgba(0,200,81,0.10)' }}>
                <div className="flex items-center gap-2 mb-4">
                  <Music className="w-4 h-4 text-[#00c851]" />
                  <span className="text-white font-black text-sm">Fila do Bar</span>
                </div>

                {/* Now playing */}
                {musicQueue?.nowPlaying ? (
                  <div className="rounded-2xl p-3 mb-3 flex items-center gap-3"
                    style={{ background: 'rgba(0,200,81,0.10)', border: '1px solid rgba(0,200,81,0.20)' }}>
                    <Disc3 className="w-10 h-10 text-[#00c851] flex-shrink-0 animate-spin" style={{ animationDuration: '3s' }} />
                    <div className="min-w-0">
                      <p className="text-[#00c851] text-[10px] font-bold uppercase tracking-widest">♪ Tocando agora</p>
                      <p className="text-white font-bold text-sm truncate">{musicQueue.nowPlaying.songTitle}</p>
                      <p className="text-white/50 text-xs truncate">{musicQueue.nowPlaying.songArtist}</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl p-3 mb-3 text-center text-white/25 text-sm border border-white/5">
                    🎵 Sem música tocando
                  </div>
                )}

                {/* Queue */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(musicQueue?.queue || []).map((req, i) => (
                    <div key={req.id} className="flex items-center gap-2 p-2.5 rounded-xl group transition-all hover:bg-[#00c851]/5"
                      style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                      <span className="text-xs font-mono text-white/20 w-5 text-center">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white text-xs font-bold truncate">{req.songTitle}</p>
                        <p className="text-white/40 text-[10px] truncate">{req.songArtist}</p>
                      </div>
                      <button onClick={() => voteSong(req.id)}
                        className="flex items-center gap-1 text-xs rounded-full px-2 py-1 transition-all hover:bg-[#00c851]/15"
                        style={{ color: '#00c851', border: '1px solid rgba(0,200,81,0.20)' }}>
                        <ThumbsUp className="w-3 h-3" /> {req.votes}
                      </button>
                    </div>
                  ))}
                  {!musicQueue?.queue?.length && (
                    <p className="text-white/20 text-xs text-center py-2">Fila vazia — pede logo!</p>
                  )}
                </div>

                <Button onClick={() => setMusicOpen(true)}
                  className="w-full mt-3 rounded-2xl font-bold text-sm text-white"
                  style={{ background: 'linear-gradient(135deg, #00c851, #00a844)', boxShadow: '0 0 15px rgba(0,200,81,0.25)' }}>
                  🎵 Pedir Música
                </Button>
              </div>
            )}

            {/* People in room */}
            <div className="p-4 overflow-y-auto flex-1">
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-4 h-4 text-[#00c851]" />
                <span className="text-white font-black text-sm">Quem tá aqui</span>
                <span className="text-[#00c851] text-xs font-bold bg-[#00c851]/10 rounded-full px-2 py-0.5">{occupants.length}</span>
              </div>

              {occupants.length === 0 && (
                <p className="text-white/20 text-xs text-center py-4">Sala vazia...</p>
              )}

              <div className="space-y-3">
                {occupants.map(user => (
                  <button key={user.id}
                    onClick={() => setLocation(`/profile/${user.id}`)}
                    className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-white/5 transition-all text-left">
                    <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0"
                      style={{ border: `2px solid ${user.avatarConfig?.frameColor || '#00c851'}40`, boxShadow: `0 0 10px ${user.avatarConfig?.frameColor || '#00c851'}20` }}>
                      <img src={getAvatarUrl(user.avatarConfig)} alt={user.displayName} className="w-full h-full object-cover bg-[#0d0d14]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-bold truncate">{user.displayName}</p>
                      <div className="flex items-center gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#00c851]" />
                        <span className="text-[#00c851]/60 text-[10px]">online</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes flyUp {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-200px) scale(1.5); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
