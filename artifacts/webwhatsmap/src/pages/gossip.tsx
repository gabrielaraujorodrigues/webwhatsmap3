import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useParams } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useGetGossipMessages, Message } from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, ArrowLeft } from 'lucide-react';

export default function GossipRoom() {
  const { id } = useParams<{ id: string }>();
  const gossipRoomId = parseInt(id || '0');
  const [, setLocation] = useLocation();
  const { currentUser, socket } = useAppContext();
  
  const { data: initialMessages = [] } = useGetGossipMessages(gossipRoomId, { query: { enabled: !!gossipRoomId } });
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgInput, setMsgInput] = useState('');
  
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
      // Assuming backend handles if this message is for this gossip room
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      socket.off('gossip-message');
    };
  }, [currentUser, socket]);

  if (!currentUser) {
    setLocation('/');
    return null;
  }

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim() || !socket) return;
    
    socket.emit('send-gossip-message', {
      gossipRoomId,
      userId: currentUser.id,
      content: msgInput.trim()
    });
    setMsgInput('');
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden">
      
      {/* Frosted Glass Secretive Vibe */}
      <div className="absolute inset-0 opacity-20 pointer-events-none"
           style={{ backgroundImage: 'radial-gradient(circle at 50% 0%, #ffffff 0%, transparent 50%)' }} />
      
      <div className="w-full max-w-2xl h-[80vh] flex flex-col bg-black/60 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl relative z-10">
        
        <div className="h-16 border-b border-white/10 flex items-center px-4 justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/map')} className="text-white/70 hover:text-white hover:bg-white/10">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <span className="text-2xl filter drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]">🤫</span>
            <div>
              <h1 className="font-bold text-lg text-white">The Vault</h1>
              <p className="text-xs text-white/50">Private Gossip Session</p>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6">
            {messages.map((msg, i) => {
              const isMe = msg.userId === currentUser.id;
              const avatarUrl = getAvatarUrl(msg.avatarConfig);
              
              return (
                <div key={msg.id || i} className={`flex items-end gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-white/20 opacity-80 hover:opacity-100 transition-opacity">
                    <img src={avatarUrl} alt={msg.userName} className="w-full h-full object-cover bg-black" />
                  </div>
                  <div className={`max-w-[80%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] text-white/40 mb-1 font-mono uppercase tracking-widest">{msg.userName}</span>
                    <div 
                      className={`px-4 py-2 rounded-2xl backdrop-blur-md border ${
                        isMe 
                          ? 'bg-white/10 text-white border-white/20 rounded-br-none' 
                          : 'bg-black/50 text-white/90 border-white/10 rounded-bl-none'
                      }`}
                    >
                      <p className="text-sm font-mono tracking-tight">{msg.content}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-white/10">
          <form onSubmit={sendMessage} className="flex gap-2 relative">
            <Input 
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Spill the tea..."
              className="flex-1 bg-white/5 border-white/20 text-white placeholder:text-white/30 rounded-full pl-6 font-mono text-sm focus-visible:ring-white/30"
            />
            <Button type="submit" disabled={!msgInput.trim()} className="rounded-full w-10 h-10 p-0 bg-white/10 hover:bg-white/20 text-white border border-white/20">
              <Send className="w-4 h-4 ml-1" />
            </Button>
          </form>
        </div>

      </div>
    </div>
  );
}
