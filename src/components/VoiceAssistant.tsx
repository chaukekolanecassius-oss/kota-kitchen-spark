import React from 'react';
import { Mic, MicOff, X, Monitor } from 'lucide-react';
import { useVoiceAssistant, VoiceState } from '@/hooks/useVoiceAssistant';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import './VoiceAssistant.css';

const VoiceIcon: React.FC<{ state: VoiceState }> = ({ state }) => {
  if (state === 'speaking') {
    return (
      <div className="sound-waves">
        <div className="sound-wave" />
        <div className="sound-wave" />
        <div className="sound-wave" />
        <div className="sound-wave" />
        <div className="sound-wave" />
      </div>
    );
  }

  if (state === 'processing') {
    return (
      <div className="icon-inner">
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
    );
  }

  return <Mic className="w-6 h-6" />;
};

const getStateLabel = (state: VoiceState): string => {
  switch (state) {
    case 'listening':
      return 'Listening...';
    case 'processing':
      return 'Thinking...';
    case 'speaking':
      return 'Speaking...';
    default:
      return 'Tap to speak';
  }
};

export const VoiceAssistant: React.FC = () => {
  const {
    state,
    isActive,
    transcript,
    conversationHistory,
    activate,
    deactivate,
  } = useVoiceAssistant();

  if (!isActive) {
    return (
      <div className="voice-assistant-container">
        <button
          onClick={activate}
          className="voice-button bg-primary text-primary-foreground hover:bg-primary/90"
          aria-label="Activate voice assistant"
        >
          <Mic className="w-7 h-7" />
        </button>
      </div>
    );
  }

  return (
    <div className="voice-assistant-container">
      {/* Expanded panel */}
      <Card className="voice-panel bg-card border-border">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold text-card-foreground">
            🎤 Khosi - Voice Assistant
          </CardTitle>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={deactivate}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="space-y-3">
          {/* Screen sharing indicator */}
          <div className="screen-indicator bg-muted text-muted-foreground">
            <Monitor className="w-4 h-4" />
            <span>Screen visible to assistant</span>
          </div>

          {/* Last AI message */}
          {conversationHistory.length > 0 && (
            <div className="p-3 rounded-lg bg-primary/10 text-sm text-foreground">
              {conversationHistory[conversationHistory.length - 1]?.content}
            </div>
          )}

          {/* Transcript */}
          <div className="transcript-text text-muted-foreground">
            {transcript || getStateLabel(state)}
          </div>

          {/* State indicator */}
          <div className="flex justify-center">
            <div 
              className={`voice-button ${state} bg-primary text-primary-foreground`}
              style={{ width: 48, height: 48 }}
            >
              <VoiceIcon state={state} />
            </div>
          </div>

          {/* Instructions */}
          <p className="text-xs text-center text-muted-foreground">
            {state === 'listening' 
              ? 'Speak now - I can see your screen and help you!'
              : state === 'speaking'
              ? 'Wait for me to finish...'
              : 'Processing your request...'
            }
          </p>
        </CardContent>
      </Card>

      {/* Mini button when panel is open */}
      <button
        onClick={deactivate}
        className="voice-button bg-destructive text-destructive-foreground hover:bg-destructive/90"
        aria-label="Close voice assistant"
      >
        <MicOff className="w-6 h-6" />
      </button>
    </div>
  );
};

export default VoiceAssistant;
