import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useListRooms, useListGossipRooms, useCreateGossipRoom, Room } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { AvatarBubble } from '@/components/AvatarBubble';
import { MapPin, Users, LogOut, MessageSquareWarning, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export default function NeighborhoodMap() {
  const [, setLocation] = useLocation();
  const { currentUser, setCurrentUser, onlineUsers, presenceMap, socket } = useAppContext();
  const { data: rooms = [], isLoading } = useListRooms();
  const { data: gossipRooms = [], refetch: refetchGossipRooms } = useListGossipRooms();
  const createGossipRoom = useCreateGossipRoom();
  const { toast } = useToast();

  const [newGossipName, setNewGossipName] = useState('');

  useEffect(() => {
    if (!currentUser) {
      setLocation('/');
      return;
    }

    if (socket) {
      socket.on('user-joined-room', (data: { userName: string; roomName: string }) => {
        toast({
          title: "Someone walked in",
          description: `${data.userName} joined ${data.roomName}`,
        });
      });

      socket.on('user-left-room', (data: { userName: string; roomName: string }) => {
        // Optional toast
      });

      socket.on('entry-approved', (data: { roomId: number }) => {
        toast({
          title: "Entry Approved",
          description: "The host let you in!",
        });
        setLocation(`/room/${data.roomId}`);
      });

      socket.on('entry-rejected', () => {
        toast({
          title: "Entry Denied",
          description: "The host rejected your entry request.",
          variant: "destructive"
        });
      });
    }

    return () => {
      if (socket) {
        socket.off('user-joined-room');
        socket.off('user-left-room');
        socket.off('entry-approved');
        socket.off('entry-rejected');
      }
    };
  }, [currentUser, socket, toast, setLocation]);

  const handleLogout = () => {
    setCurrentUser(null);
    setLocation('/');
  };

  const handleRoomClick = (room: Room) => {
    if (!currentUser) return;
    
    if (room.requiresApproval && room.userCount > 0) {
      toast({
        title: "Knocking...",
        description: `Asking permission to enter ${room.name}.`,
      });
      if (socket) {
        socket.emit('request-entry', { userId: currentUser.id, roomId: room.id });
      }
    } else {
      if (socket) {
        socket.emit('join-room', { userId: currentUser.id, roomId: room.id });
      }
      setLocation(`/room/${room.id}`);
    }
  };

  const handleCreateGossip = () => {
    if (!newGossipName.trim() || !currentUser) return;
    createGossipRoom.mutate({
      data: {
        name: newGossipName,
        creatorId: currentUser.id,
        memberIds: [currentUser.id]
      }
    }, {
      onSuccess: (newRoom) => {
        refetchGossipRooms();
        setLocation(`/gossip/${newRoom.id}`);
      }
    });
  };

  const usersByRoom = useMemo(() => {
    const map: Record<number, typeof onlineUsers> = {};
    onlineUsers.forEach(user => {
      const roomId = presenceMap[user.id];
      if (roomId) {
        if (!map[roomId]) map[roomId] = [];
        map[roomId].push(user);
      }
    });
    return map;
  }, [onlineUsers, presenceMap]);

  const wanderingUsers = onlineUsers.filter(u => !presenceMap[u.id]);
  const myGossipRooms = gossipRooms.filter(r => currentUser && r.memberIds.includes(currentUser.id));

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
  }

  return (
    <div className="min-h-screen w-full bg-background map-grid-pattern relative overflow-hidden flex flex-col md:flex-row">
      
      {/* Sidebar */}
      <div className="w-full md:w-72 bg-card/80 backdrop-blur-xl border-r border-border flex flex-col h-[100dvh] z-10">
        
        {/* Online Now Section */}
        <div className="p-4 border-b border-border flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 neon-text-primary text-primary">
              <Users className="w-4 h-4" /> Online Now
            </h2>
            <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full font-mono">{onlineUsers.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {onlineUsers.map(user => {
              const currentRoomId = presenceMap[user.id];
              const currentRoom = rooms.find(r => r.id === currentRoomId);
              return (
                <div key={user.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer group" onClick={() => setLocation(`/profile/${user.id}`)}>
                  <AvatarBubble user={user} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">{user.displayName}</p>
                    <p className="text-[10px] text-muted-foreground truncate uppercase font-bold">
                      {currentRoom ? currentRoom.name : 'Outside'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gossip Rooms Section */}
        <div className="p-4 border-b border-border shrink-0 max-h-48 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-white/50">
              <MessageSquareWarning className="w-4 h-4" /> Secrets
            </h2>
            
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="w-6 h-6 h-7 w-7 text-white/50 hover:text-white">
                  <Plus className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="border-white/10 bg-black/90 neon-glow-secondary">
                <DialogHeader>
                  <DialogTitle>Start a Rumor</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <Input 
                    placeholder="Gossip Room Name" 
                    value={newGossipName} 
                    onChange={e => setNewGossipName(e.target.value)} 
                    className="bg-white/5 border-white/10 focus-visible:ring-white/30"
                  />
                  <Button className="w-full bg-white text-black hover:bg-white/90" onClick={handleCreateGossip} disabled={!newGossipName}>
                    Create Vault
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          <div className="overflow-y-auto custom-scrollbar flex-1 space-y-1">
            {myGossipRooms.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">No active rumors.</p>
            ) : (
              myGossipRooms.map(room => (
                <div 
                  key={room.id} 
                  className="p-2 bg-white/5 hover:bg-white/10 rounded-md cursor-pointer transition-colors flex items-center justify-between"
                  onClick={() => setLocation(`/gossip/${room.id}`)}
                >
                  <span className="text-sm truncate">🤫 {room.name}</span>
                  <span className="text-[10px] text-white/30">{room.memberCount} members</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* User Profile Footer */}
        <div className="p-4 shrink-0 bg-background/50">
          {currentUser && (
            <div className="flex items-center gap-3">
              <AvatarBubble user={{...currentUser, isOnline: true}} size="sm" onClick={() => setLocation(`/profile/${currentUser.id}`)} className="cursor-pointer hover:scale-105 transition-transform" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">You</p>
                <p className="text-[10px] text-muted-foreground uppercase font-bold truncate">{currentUser.whatsappNumber}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={handleLogout} className="text-muted-foreground hover:text-destructive">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Main Map Canvas */}
      <div className="flex-1 relative overflow-auto custom-scrollbar">
        <div className="min-w-[1000px] min-h-[800px] w-full h-full relative p-8">
          
          {rooms.map((room) => {
            const x = room.positionX || Math.floor(Math.random() * 80) + 10;
            const y = room.positionY || Math.floor(Math.random() * 80) + 10;
            const occupants = usersByRoom[room.id] || [];
            
            return (
              <div 
                key={room.id}
                className="absolute flex flex-col items-center group cursor-pointer transition-transform hover:scale-105"
                style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                onClick={() => handleRoomClick(room)}
              >
                {/* Floating Avatars */}
                <div className="absolute -top-12 flex -space-x-4 pointer-events-none z-20">
                  {occupants.slice(0, 3).map((user, i) => (
                    <AvatarBubble key={user.id} user={user} size="sm" className={`z-[${3-i}]`} />
                  ))}
                  {occupants.length > 3 && (
                    <div className="w-8 h-8 rounded-full bg-background border-2 border-primary flex items-center justify-center text-xs font-bold z-0">
                      +{occupants.length - 3}
                    </div>
                  )}
                </div>

                {/* Building Icon */}
                <div 
                  className="w-24 h-24 rounded-2xl flex items-center justify-center shadow-xl transition-all duration-300 relative z-10"
                  style={{ 
                    backgroundColor: `${room.color}20`,
                    border: `2px solid ${room.color}`,
                    boxShadow: `0 0 20px ${room.color}40, inset 0 0 20px ${room.color}20`
                  }}
                >
                  <span className="text-4xl filter drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                    {room.emoji}
                  </span>
                  
                  {room.requiresApproval && (
                    <div className="absolute -bottom-2 -right-2 w-6 h-6 bg-destructive rounded-full flex items-center justify-center text-xs shadow-lg">
                      🔒
                    </div>
                  )}
                </div>

                <div className="mt-3 bg-card/80 backdrop-blur-md px-4 py-1 rounded-full border border-border shadow-lg group-hover:border-primary/50 transition-colors">
                  <p className="font-bold text-sm whitespace-nowrap" style={{ color: room.color, textShadow: `0 0 5px ${room.color}80` }}>
                    {room.name}
                  </p>
                </div>
              </div>
            );
          })}

          {/* Spawning Area */}
          <div className="absolute bottom-8 left-8 flex flex-wrap gap-4 max-w-md bg-card/50 backdrop-blur-xl p-4 rounded-xl border border-border">
            <p className="w-full text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Street Level</p>
            <div className="flex gap-2 flex-wrap">
              {wanderingUsers.map(user => (
                <AvatarBubble key={user.id} user={user} size="sm" showName onClick={() => setLocation(`/profile/${user.id}`)} />
              ))}
              {wanderingUsers.length === 0 && (
                <p className="text-xs text-muted-foreground italic w-full">Quiet streets tonight.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
