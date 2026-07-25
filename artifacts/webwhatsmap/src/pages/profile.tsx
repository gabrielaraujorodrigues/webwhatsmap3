import React, { useMemo } from 'react';
import { useLocation, useParams } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useGetUser, useCreateMarriage, useListRooms } from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Heart, MapPin, Activity, CalendarDays } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

export default function Profile() {
  const { id } = useParams<{ id: string }>();
  const targetUserId = parseInt(id || '0');
  const [, setLocation] = useLocation();
  const { currentUser, onlineUsers, presenceMap } = useAppContext();
  const { toast } = useToast();

  const { data: user, isLoading } = useGetUser(targetUserId);
  const { data: rooms = [] } = useListRooms();
  const createMarriage = useCreateMarriage();

  // If user is married, fetch their partner
  const { data: partner } = useGetUser(user?.marriedToId || 0, {
    query: { enabled: !!user?.marriedToId }
  });

  const isOnline = onlineUsers.some(u => u.id === targetUserId);
  const currentRoomId = presenceMap[targetUserId];
  const currentRoom = useMemo(() => rooms.find(r => r.id === currentRoomId), [rooms, currentRoomId]);

  if (!currentUser) {
    setLocation('/');
    return null;
  }

  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const handlePropose = () => {
    createMarriage.mutate({
      data: {
        proposerId: currentUser.id,
        proposedToId: targetUserId
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Proposal Sent! 💍",
          description: `You proposed to ${user.displayName}. Fingers crossed!`,
        });
      },
      onError: () => {
        toast({
          title: "Proposal Failed",
          description: "Something went wrong, or they already have pending proposals.",
          variant: "destructive"
        });
      }
    });
  };

  const isMe = currentUser.id === targetUserId;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-background map-grid-pattern relative overflow-hidden">
      
      {/* Background decorations */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary/10 rounded-full blur-[100px] pointer-events-none" />

      <Card className="w-full max-w-lg bg-card/80 backdrop-blur-xl border border-border shadow-2xl relative z-10 overflow-hidden">
        
        {/* Header Banner */}
        <div className="h-32 bg-gradient-to-r from-primary/40 to-secondary/40 relative">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setLocation('/map')} 
            className="absolute top-4 left-4 text-white hover:bg-black/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </div>

        {/* Profile Info */}
        <CardContent className="px-8 pb-8 pt-0 relative">
          
          <div className="flex justify-between items-end mb-6">
            <div className="relative -mt-16">
              <div 
                className="w-32 h-32 rounded-full border-4 overflow-hidden bg-card transition-all duration-500 hover:scale-105"
                style={{ 
                  borderColor: isOnline ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
                  boxShadow: isOnline ? `0 0 20px hsla(var(--primary) / 0.5)` : 'none'
                }}
              >
                <img src={getAvatarUrl(user.avatarConfig)} alt={user.displayName} className="w-full h-full object-cover" />
              </div>
              {isOnline && (
                <div className="absolute bottom-2 right-2 w-5 h-5 bg-green-500 rounded-full border-2 border-background" />
              )}
            </div>

            {!isMe && !user.marriedToId && (
              <Button 
                onClick={handlePropose}
                disabled={createMarriage.isPending}
                className="bg-primary/20 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/50 transition-all hover:neon-glow-primary"
              >
                <Heart className="w-4 h-4 mr-2" /> Propose
              </Button>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-black neon-text-primary mb-1">{user.displayName}</h1>
              <p className="text-muted-foreground font-mono text-sm">{user.whatsappNumber}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 p-4 rounded-xl bg-background/50 border border-border">
              
              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4 text-secondary" />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs uppercase tracking-wider font-bold mb-0.5">Status</p>
                  <p className="font-medium text-foreground">{isOnline ? 'Online Now' : 'Offline'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-accent" />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs uppercase tracking-wider font-bold mb-0.5">Location</p>
                  <p className="font-medium text-foreground">
                    {currentRoom ? currentRoom.name : (isOnline ? 'Wandering Outside' : 'Unknown')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-muted-foreground text-xs uppercase tracking-wider font-bold mb-0.5">Joined</p>
                  <p className="font-medium text-foreground">{format(new Date(user.createdAt), 'MMMM d, yyyy')}</p>
                </div>
              </div>
            </div>

            {/* Marriage Status */}
            {user.marriedToId && partner && (
              <div className="mt-8 pt-6 border-t border-border text-center">
                <div className="inline-flex items-center justify-center gap-4 bg-accent/10 border border-accent/30 rounded-full px-6 py-2 neon-glow-accent">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-accent">
                    <img src={getAvatarUrl(user.avatarConfig)} alt="" />
                  </div>
                  <Heart className="w-5 h-5 text-accent animate-pulse" />
                  <div 
                    className="w-8 h-8 rounded-full overflow-hidden border border-accent cursor-pointer transition-transform hover:scale-110"
                    onClick={() => setLocation(`/profile/${partner.id}`)}
                  >
                    <img src={getAvatarUrl(partner.avatarConfig)} alt="" />
                  </div>
                  <span className="text-sm font-bold text-accent ml-2">Married to {partner.displayName}</span>
                </div>
              </div>
            )}
            
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
