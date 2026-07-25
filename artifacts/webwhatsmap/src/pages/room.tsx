import React, { useEffect, useState, useRef } from 'react';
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
  EntryRequest
} from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AvatarBubble } from '@/components/AvatarBubble';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Music, Check, X, Send, ArrowLeft, Disc3 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = parseInt(id || '0');
  const [, setLocation] = useLocation();
  const { currentUser, socket, onlineUsers, presenceMap } = useAppContext();
  const { toast } = useToast();

  const { data: rooms = [] } = useListRooms();
  const { data: initialMessages = [] } = useGetRoomMessages(roomId, { query: { enabled: !!roomId } });
  const { data: initialMusicQueue } = useGetMusicQueue(roomId, { query: { enabled: !!roomId } });
  
  // Added useListEntryRequests hook here
  const { data: initialEntryRequests = [] } = useListEntryRequests(roomId, { query: { enabled: !!roomId && room?.requiresApproval } });
  
  const room = rooms.find(r => r.id === roomId);

  const [messages, setMessages] = useState<Message[]>([]);
  const [msgInput, setMsgInput] = useState('');
  const [musicQueue, setMusicQueue] = useState<MusicQueue | null>(null);
  const [entryRequests, setEntryRequests] = useState<EntryRequest[]>([]);
  
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize data from queries
  useEffect(() => {
    if (initialMessages.length > 0) setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    if (initialMusicQueue) setMusicQueue(initialMusicQueue);
  }, [initialMusicQueue]);

  useEffect(() => {
    if (initialEntryRequests.length > 0) setEntryRequests(initialEntryRequests.filter(r => r.status === 'pending'));
  }, [initialEntryRequests]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Socket setup
  useEffect(() => {
    if (!currentUser || !socket || !room) return;

    socket.emit('join-room', { userId: currentUser.id, roomId });

    socket.on('room-message', (msg: Message) => {
      if (msg.roomId === roomId) {
        setMessages(prev => [...prev, msg]);
      }
    });

    socket.on('music-queue-updated', (data: { roomId: number, queue: MusicQueue }) => {
      if (data.roomId === roomId) {
        setMusicQueue(data.queue);
      }
    });

    socket.on('entry-request-received', (request: EntryRequest) => {
      if (request.roomId === roomId) {
        setEntryRequests(prev => [...prev, request]);
        toast({
          title: "Knock Knock",
          description: `${request.userName} is asking to enter.`,
        });
      }
    });

    return () => {
      socket.emit('leave-room', { userId: currentUser.id, roomId });
      socket.off('room-message');
      socket.off('music-queue-updated');
      socket.off('entry-request-received');
    };
  }, [currentUser, socket, roomId, room, toast]);

  if (!currentUser) {
    setLocation('/');
    return null;
  }

  if (!room) {
    return <div className="p-8 text-center">Loading Room...</div>;
  }

  // Derived state for room occupants
  const occupants = onlineUsers.filter(u => presenceMap[u.id] === roomId);
  const isBar = room.type === 'bar' || room.type === 'dance_floor';

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgInput.trim() || !socket) return;
    
    socket.emit('send-message', {
      roomId,
      userId: currentUser.id,
      content: msgInput.trim()
    });
    setMsgInput('');
  };

  const handleRequestSong = () => {
    if (!songTitle.trim() || !songArtist.trim() || !socket) return;
    socket.emit('request-music', {
      roomId,
      userId: currentUser.id,
      songTitle,
      songArtist
    });
    setSongTitle('');
    setSongArtist('');
  };

  const handleVoteSong = (requestId: number) => {
    if (!socket) return;
    socket.emit('vote-music', { roomId, requestId, userId: currentUser.id });
  };

  const approveRequest = (requestId: number, userId: number) => {
    if (!socket) return;
    socket.emit('approve-entry', { requestId, userId });
    setEntryRequests(prev => prev.filter(r => r.id !== requestId));
  };

  const rejectRequest = (requestId: number) => {
    if (!socket) return;
    socket.emit('reject-entry', { requestId });
    setEntryRequests(prev => prev.filter(r => r.id !== requestId));
  };

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col md:flex-row overflow-hidden relative map-grid-pattern">
      
      {/* Background Room Glow */}
      <div 
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{ 
          background: `radial-gradient(circle at 50% 50%, ${room.color} 0%, transparent 70%)` 
        }} 
      />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-[100dvh] z-10 border-r border-border">
        
        {/* Room Header */}
        <div className="h-16 border-b border-border bg-card/80 backdrop-blur-xl flex items-center px-4 justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setLocation('/map')} className="hover:bg-white/10">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-lg"
              style={{ backgroundColor: `${room.color}20`, border: `1px solid ${room.color}` }}
            >
              {room.emoji}
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight" style={{ color: room.color, textShadow: `0 0 5px ${room.color}80` }}>
                {room.name}
              </h1>
              <p className="text-xs text-muted-foreground leading-tight">{room.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono text-muted-foreground">{occupants.length} / {room.maxCapacity}</span>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-6">
            {messages.map((msg, i) => {
              const isMe = msg.userId === currentUser.id;
              const avatarUrl = getAvatarUrl(msg.avatarConfig);
              
              return (
                <div key={msg.id || i} className={`flex items-end gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-border">
                    <img src={avatarUrl} alt={msg.userName} className="w-full h-full object-cover bg-card" />
                  </div>
                  <div className={`max-w-[70%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <span className="text-xs text-muted-foreground mb-1 font-medium">{msg.userName}</span>
                    <div 
                      className={`px-4 py-2 rounded-2xl ${
                        isMe 
                          ? 'bg-primary text-primary-foreground rounded-br-none neon-glow-primary' 
                          : 'bg-card text-card-foreground rounded-bl-none border border-border'
                      }`}
                    >
                      <p className="text-sm break-words">{msg.content}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 bg-card/50 backdrop-blur-md border-t border-border">
          <form onSubmit={sendMessage} className="flex gap-2">
            <Input 
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder="Say something to the room..."
              className="flex-1 bg-background border-muted"
            />
            <Button type="submit" disabled={!msgInput.trim()} className="bg-primary hover:bg-primary/90 hover:neon-glow-primary transition-all">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-full md:w-80 lg:w-96 bg-card/80 backdrop-blur-xl h-[100dvh] flex flex-col z-10 overflow-y-auto">
        
        {/* Entry Requests Panel */}
        {entryRequests.length > 0 && (
          <div className="p-4 border-b border-border bg-destructive/10">
            <h3 className="text-sm font-bold text-destructive mb-3 flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-destructive"></span>
              </span>
              Knocking at the door ({entryRequests.length})
            </h3>
            <div className="space-y-2">
              {entryRequests.map(req => (
                <div key={req.id} className="flex items-center justify-between bg-background/50 p-2 rounded-lg border border-destructive/20">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <img src={getAvatarUrl(req.avatarConfig)} className="w-6 h-6 rounded-full bg-card" />
                    <span className="text-sm font-medium truncate">{req.userName}</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-green-500 hover:text-green-400 hover:bg-green-500/20" onClick={() => approveRequest(req.id, req.userId)}>
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-red-500 hover:text-red-400 hover:bg-red-500/20" onClick={() => rejectRequest(req.id)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Music Queue (if applicable) */}
        {isBar && (
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold flex items-center gap-2 text-accent neon-text-accent">
                <Music className="w-4 h-4" /> DJ Set List
              </h3>
              
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-7 text-xs border-accent text-accent hover:bg-accent hover:text-white">
                    Request Song
                  </Button>
                </DialogTrigger>
                <DialogContent className="border-accent/20 neon-glow-accent">
                  <DialogHeader>
                    <DialogTitle>Request a Song</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Input placeholder="Song Title" value={songTitle} onChange={e => setSongTitle(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Input placeholder="Artist" value={songArtist} onChange={e => setSongArtist(e.target.value)} />
                    </div>
                    <Button className="w-full bg-accent hover:bg-accent/90" onClick={handleRequestSong} disabled={!songTitle || !songArtist}>
                      Add to Queue
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            {musicQueue?.nowPlaying ? (
              <div className="mb-4 bg-accent/10 border border-accent/30 rounded-xl p-3 flex items-center gap-3">
                <Disc3 className="w-8 h-8 text-accent animate-[spin_3s_linear_infinite]" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-accent font-bold uppercase mb-0.5">Now Playing</p>
                  <p className="text-sm font-bold truncate">{musicQueue.nowPlaying.songTitle}</p>
                  <p className="text-xs text-muted-foreground truncate">{musicQueue.nowPlaying.songArtist}</p>
                </div>
              </div>
            ) : (
              <div className="mb-4 bg-card/50 rounded-xl p-3 text-center text-sm text-muted-foreground border border-border">
                Nothing playing right now.
              </div>
            )}

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
              {musicQueue?.queue.map((req, i) => (
                <div key={req.id} className="flex items-center gap-2 bg-background p-2 rounded-lg border border-border group transition-all hover:border-accent/50">
                  <span className="text-xs font-mono text-muted-foreground w-4">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{req.songTitle}</p>
                    <p className="text-xs text-muted-foreground truncate">{req.songArtist}</p>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 px-2 text-xs flex items-center gap-1 group-hover:bg-accent/20 group-hover:text-accent transition-colors"
                    onClick={() => handleVoteSong(req.id)}
                  >
                    <span>▲</span> {req.votes}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Room Occupants */}
        <div className="p-4 flex-1">
          <h3 className="text-sm font-bold mb-4 text-muted-foreground uppercase tracking-wider">Here Now</h3>
          <div className="grid grid-cols-3 gap-4">
            {occupants.map(user => (
              <AvatarBubble key={user.id} user={user} size="lg" showName onClick={() => setLocation(`/profile/${user.id}`)} />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
