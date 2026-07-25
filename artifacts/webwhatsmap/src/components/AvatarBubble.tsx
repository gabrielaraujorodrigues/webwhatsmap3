import React from 'react';
import { User } from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface AvatarBubbleProps {
  user: User;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showName?: boolean;
  className?: string;
  onClick?: () => void;
}

export function AvatarBubble({ user, size = 'md', showName = false, className, onClick }: AvatarBubbleProps) {
  const url = getAvatarUrl(user.avatarConfig);
  
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24',
  };

  const frameColor = user.avatarConfig?.frameColor || 'hsl(var(--primary))';
  
  return (
    <div className={cn("flex flex-col items-center gap-1", className)} onClick={onClick} style={{ cursor: onClick ? 'pointer' : 'default' }}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div 
            className={cn(
              "relative rounded-full bg-card overflow-hidden transition-transform duration-300",
              sizeClasses[size],
              user.isOnline ? "neon-glow-primary scale-110" : "border-2 border-muted grayscale opacity-70"
            )}
            style={{ 
              borderColor: user.isOnline ? frameColor : undefined,
              borderWidth: user.isOnline ? '3px' : undefined,
              boxShadow: user.isOnline ? `0 0 10px ${frameColor}80, 0 0 20px ${frameColor}50` : undefined
            }}
          >
            <img src={url} alt={user.displayName} className="w-full h-full object-cover" />
            
            {user.isOnline && (
              <div className="absolute bottom-0 right-0 w-1/4 h-1/4 bg-green-500 rounded-full border-2 border-background" />
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p className="font-bold">{user.displayName}</p>
          <p className="text-xs text-muted-foreground">{user.whatsappNumber}</p>
        </TooltipContent>
      </Tooltip>
      
      {showName && (
        <span className="text-xs font-medium text-center truncate max-w-[80px]">
          {user.displayName}
        </span>
      )}
    </div>
  );
}
