import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useParams } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useGetGossipMessages, Message } from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';
import { ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

const GOSSIP_EMOJIS = ['👀', '🤫', '😏', '🙈', '💅', '👂', '🕵️', '🤭', '😬', '🫢'];

export default function GossipRoom() {
  const { id } = useParams<{ id: string }>();
  const gossipRoomId = parseInt(id || '0');
  const [, setLocation] = useLocation();
  const { currentUser, socket } = useAppContext();

  const { data: initialMessages = [] } = useGetGossipMessages(gossipRoomId, { query: { enabled: !!gossipRoomId } });

  const [messages, setMessages] = useState<Message[]>([]);
  const [msgInput, setMsgInput] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialMessages.length > 0) setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!currentUser || !socket) return;
    socket.on('gossip-message', (msg: Message) => {
      setMessages(prev => [...prev, msg]);
    });
    return () => { socket.off('gossip-message'); };
  }, [currentUser, socket]);

  if (!currentUser) { setLocation('/'); return null; }

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim() || !socket) return;
    socket.emit('send-gossip-message', { gossipRoomId, userId: currentUser.id, content: msgInput.trim() });
    setMsgInput('');
    setShowEmoji(false);
  };

  const insertEmoji = (emoji: string) => {
    setMsgInput(prev => prev + emoji);
  };

  return (
    <div
      className="min-h-[100dvh] w-full flex items-center justify-center relative overflow-hidden"
      style={{
        background: 'radial-gradient(ellipse at top, #1a0933 0%, #0a0a0f 60%)',
      }}
    >
      {/* Decorative floating emojis */}
      {['👀', '🤫', '💅', '👂', '🕵️', '😏', '🙈', '🤭'].map((e, i) => (
        <div
          key={i}
          className="absolute text-4xl opacity-8 pointer-events-none select-none animate-pulse"
          style={{
            top: `${10 + (i * 11) % 80}%`,
            left: `${5 + (i * 13) % 90}%`,
            animationDelay: `${i * 0.7}s`,
            animationDuration: `${3 + i * 0.5}s`,
            filter: 'blur(1px)',
          }}
        >
          {e}
        </div>
      ))}

      {/* Grid bg */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(147,51,234,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(147,51,234,0.04) 1px, transparent 1px)',
        backgroundSize: '40px 40px'
      }} />

      <div className="relative z-10 w-full max-w-2xl h-[100dvh] sm:h-[85vh] flex flex-col bg-black/50 backdrop-blur-3xl sm:rounded-3xl border border-purple-500/20 shadow-2xl overflow-hidden">

        {/* Header */}
        <div
          className="flex items-center px-4 py-3 border-b border-purple-500/20"
          style={{ background: 'linear-gradient(135deg, #1a0933ee, #0a0a14ee)' }}
        >
          <Button variant="ghost" size="icon" onClick={() => setLocation('/map')}
            className="text-purple-300/70 hover:text-purple-300 hover:bg-purple-500/10 rounded-full mr-2">
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="w-10 h-10 rounded-full bg-purple-500/20 border border-purple-500/40 flex items-center justify-center mr-3 text-xl"
               style={{ boxShadow: '0 0 20px #9333ea40' }}>
            👁️
          </div>

          <div className="flex-1">
            <h1 className="font-black text-white text-base leading-none">🤫 Sala Secreta</h1>
            <p className="text-purple-300/50 text-xs mt-0.5">O que rolar aqui, fica aqui...</p>
          </div>

          {/* Floating gossip emojis in header */}
          <div className="flex gap-1 text-lg opacity-60">
            <span>👀</span><span>🤭</span><span>💅</span>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 relative">
          {/* Wallpaper overlay */}
          <div className="absolute inset-0 pointer-events-none" style={{
            backgroundImage: `
              radial-gradient(circle at 20% 30%, rgba(147,51,234,0.05) 0%, transparent 50%),
              radial-gradient(circle at 80% 70%, rgba(147,51,234,0.05) 0%, transparent 50%)
            `
          }} />

          <div className="p-4 space-y-4 relative z-10">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="text-5xl mb-4">🤫</div>
                <p className="text-purple-300/40 text-sm font-medium">Nenhuma fofoca ainda...</p>
                <p className="text-purple-300/20 text-xs mt-1">Seja o primeiro a contar! 👀</p>
              </div>
            )}

            {messages.map((msg, i) => {
              const isMe = msg.userId === currentUser.id;
              const avatarUrl = getAvatarUrl(msg.avatarConfig);

              return (
                <div key={msg.id || i} className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  {/* Avatar */}
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-purple-500/30">
                    <img src={avatarUrl} alt={msg.userName} className="w-full h-full object-cover bg-[#0d0d14]" />
                  </div>

                  <div className={`max-w-[75%] flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] text-purple-300/40 font-mono uppercase tracking-wider px-2">
                      {isMe ? 'você' : msg.userName}
                    </span>
                    <div
                      className="px-4 py-2.5 rounded-2xl text-sm leading-relaxed"
                      style={isMe ? {
                        background: 'linear-gradient(135deg, #9333ea40, #7c3aed30)',
                        border: '1px solid rgba(147,51,234,0.3)',
                        borderBottomRightRadius: '4px',
                        color: 'white',
                      } : {
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        borderBottomLeftRadius: '4px',
                        color: 'rgba(255,255,255,0.85)',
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
        </ScrollArea>

        {/* Emoji picker */}
        {showEmoji && (
          <div className="border-t border-purple-500/20 bg-black/40 p-3">
            <div className="flex flex-wrap gap-2">
              {[
                '👀','🤫','😏','🙈','💅','👂','🕵️','🤭','😬','🫢',
                '🗣️','💬','🔥','☕','🧃','💀','🤡','🫦','👁️‍🗨️','🫣',
                '😂','🥹','😭','🤣','💯','❤️','😘','🫶','✨','💫',
              ].map(e => (
                <button key={e} onClick={() => insertEmoji(e)}
                  className="text-2xl hover:scale-125 transition-transform active:scale-90">
                  {e}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-3 border-t border-purple-500/20 bg-black/30">
          <form onSubmit={sendMessage} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEmoji(!showEmoji)}
              className="text-2xl flex-shrink-0 hover:scale-110 transition-transform"
            >
              😏
            </button>
            <input
              value={msgInput}
              onChange={e => setMsgInput(e.target.value)}
              placeholder="Conta a fofoca... 👀"
              className="flex-1 bg-white/5 border border-purple-500/20 rounded-full px-4 py-2.5 text-white text-sm placeholder:text-purple-300/30 focus:outline-none focus:border-purple-500/50 focus:shadow-[0_0_0_2px_#9333ea20]"
            />
            <Button
              type="submit"
              disabled={!msgInput.trim()}
              size="icon"
              className="rounded-full w-10 h-10 flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #9333ea, #7c3aed)', boxShadow: '0 0 15px #9333ea40' }}
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
