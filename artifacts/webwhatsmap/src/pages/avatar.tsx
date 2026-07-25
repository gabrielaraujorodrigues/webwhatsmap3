import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useAppContext } from '@/context/AppContext';
import { useUpdateUser, AvatarConfig, AvatarConfigAvatarStyle, AvatarConfigGender } from '@workspace/api-client-react';
import { getAvatarUrl } from '@/lib/avatar';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Wand2, ArrowRight } from 'lucide-react';
import { AvatarBubble } from '@/components/AvatarBubble';

const COLORS = [
  '#ff00ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000', 
  '#8a2be2', '#ff1493', '#00ced1', '#32cd32', '#ff4500'
];

export default function AvatarCreator() {
  const [, setLocation] = useLocation();
  const { currentUser, setCurrentUser } = useAppContext();
  const updateUser = useUpdateUser();

  const [config, setConfig] = useState<AvatarConfig>(currentUser?.avatarConfig || {
    skinTone: 50,
    hairStyle: 50,
    hairColor: '#ff00ff',
    eyeStyle: 50,
    outfitColor: '#00ffff',
    gender: 'other',
    accessories: [],
    avatarStyle: 'lorelei',
    frameColor: '#8a2be2',
  });

  if (!currentUser) {
    setLocation('/');
    return null;
  }

  const handleSave = () => {
    updateUser.mutate({
      id: currentUser.id,
      data: {
        avatarConfig: config
      }
    }, {
      onSuccess: (updatedUser) => {
        setCurrentUser(updatedUser);
        setLocation('/map');
      }
    });
  };

  const randomize = () => {
    setConfig({
      skinTone: Math.floor(Math.random() * 100),
      hairStyle: Math.floor(Math.random() * 100),
      eyeStyle: Math.floor(Math.random() * 100),
      hairColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      outfitColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      frameColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      gender: ['male', 'female', 'other'][Math.floor(Math.random() * 3)] as AvatarConfigGender,
      accessories: [],
      avatarStyle: ['lorelei', 'bottts', 'adventurer', 'fun-emoji'][Math.floor(Math.random() * 4)] as AvatarConfigAvatarStyle,
    });
  };

  const currentPreviewUrl = getAvatarUrl(config);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-background map-grid-pattern">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        
        {/* Preview Panel */}
        <div className="flex flex-col items-center justify-center space-y-8 sticky top-8">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-black neon-text-accent">Create Your Look</h1>
            <p className="text-muted-foreground">This is how the neighborhood will see you.</p>
          </div>

          <div 
            className="w-64 h-64 rounded-full overflow-hidden transition-all duration-300 neon-glow-primary"
            style={{ 
              borderColor: config.frameColor,
              borderWidth: '4px',
              boxShadow: `0 0 20px ${config.frameColor}80, 0 0 40px ${config.frameColor}40`
            }}
          >
            <img src={currentPreviewUrl} alt="Avatar Preview" className="w-full h-full object-cover bg-card" />
          </div>

          <div className="flex gap-4 w-full max-w-xs">
            <Button variant="outline" onClick={randomize} className="flex-1 hover:neon-glow-secondary">
              <Wand2 className="w-4 h-4 mr-2" /> Randomize
            </Button>
            <Button onClick={handleSave} className="flex-1 bg-primary text-primary-foreground hover:neon-glow-primary" disabled={updateUser.isPending}>
              Join Map <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        {/* Controls Panel */}
        <Card className="border-accent/20 bg-background/80 backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Avatar Settings</CardTitle>
            <CardDescription>Adjust sliders and colors to match your vibe.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="space-y-3">
              <Label>Style Base</Label>
              <Select value={config.avatarStyle} onValueChange={(v: AvatarConfigAvatarStyle) => setConfig({ ...config, avatarStyle: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lorelei">Lorelei (Modern)</SelectItem>
                  <SelectItem value="bottts">Bottts (Robots)</SelectItem>
                  <SelectItem value="adventurer">Adventurer</SelectItem>
                  <SelectItem value="fun-emoji">Fun Emoji</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label>Gender Vibe</Label>
              <Select value={config.gender} onValueChange={(v: AvatarConfigGender) => setConfig({ ...config, gender: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Masculine</SelectItem>
                  <SelectItem value="female">Feminine</SelectItem>
                  <SelectItem value="other">Androgynous / Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>Skin Tone</Label>
                <span className="text-xs text-muted-foreground">{config.skinTone}</span>
              </div>
              <Slider 
                value={[config.skinTone]} 
                min={0} max={100} step={1}
                onValueChange={([v]) => setConfig({ ...config, skinTone: v })}
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>Hair Style</Label>
                <span className="text-xs text-muted-foreground">{config.hairStyle}</span>
              </div>
              <Slider 
                value={[config.hairStyle]} 
                min={0} max={100} step={1}
                onValueChange={([v]) => setConfig({ ...config, hairStyle: v })}
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between">
                <Label>Eye Style</Label>
                <span className="text-xs text-muted-foreground">{config.eyeStyle}</span>
              </div>
              <Slider 
                value={[config.eyeStyle]} 
                min={0} max={100} step={1}
                onValueChange={([v]) => setConfig({ ...config, eyeStyle: v })}
              />
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
              <div className="space-y-2">
                <Label className="text-xs">Hair Color</Label>
                <div className="flex flex-wrap gap-2">
                  {COLORS.slice(0, 5).map(c => (
                    <button 
                      key={'hair'+c} 
                      className={`w-6 h-6 rounded-full border-2 ${config.hairColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setConfig({ ...config, hairColor: c })}
                    />
                  ))}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs">Outfit Color</Label>
                <div className="flex flex-wrap gap-2">
                  {COLORS.slice(3, 8).map(c => (
                    <button 
                      key={'outfit'+c} 
                      className={`w-6 h-6 rounded-full border-2 ${config.outfitColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setConfig({ ...config, outfitColor: c })}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Neon Ring</Label>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map(c => (
                    <button 
                      key={'frame'+c} 
                      className={`w-6 h-6 rounded-full border-2 ${config.frameColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setConfig({ ...config, frameColor: c })}
                    />
                  ))}
                </div>
              </div>
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}
