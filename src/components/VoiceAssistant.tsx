import React, { useState, useCallback } from 'react';
import { useConversation } from '@elevenlabs/react';
import { Mic, MicOff, Volume2, Loader2, X, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/cloudClient';

interface VoiceAssistantProps {
  className?: string;
}

const VoiceAssistant: React.FC<VoiceAssistantProps> = ({ className }) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [showPanel, setShowPanel] = useState(false);

  const conversation = useConversation({
    onConnect: () => {
      console.log('Connected to ElevenLabs agent');
      toast({
        title: "Voice Assistant Connected",
        description: "You can now speak with the assistant.",
      });
    },
    onDisconnect: () => {
      console.log('Disconnected from ElevenLabs agent');
      setShowPanel(false);
    },
    onMessage: (message) => {
      console.log('Message from agent:', message);
    },
    onError: (error) => {
      console.error('Voice assistant error:', error);
      toast({
        title: "Connection Error",
        description: "Failed to connect to voice assistant. Please try again.",
        variant: "destructive",
      });
      setIsConnecting(false);
    },
  });

  const startConversation = useCallback(async () => {
    setIsConnecting(true);
    setShowPanel(true);

    try {
      // Request microphone permission first
      await navigator.mediaDevices.getUserMedia({ audio: true });

      // Get conversation token from edge function
      const { data, error } = await supabase.functions.invoke('elevenlabs-conversation-token');

      if (error) {
        throw new Error(error.message || 'Failed to get conversation token');
      }

      if (!data?.token) {
        throw new Error('No token received from server');
      }

      // Start the conversation with WebRTC
      await conversation.startSession({
        conversationToken: data.token,
        connectionType: 'webrtc',
      });

    } catch (error) {
      console.error('Failed to start conversation:', error);
      
      let errorMessage = 'Failed to start voice assistant.';
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = 'Microphone access denied. Please allow microphone access to use voice assistant.';
        } else {
          errorMessage = error.message;
        }
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      setShowPanel(false);
    } finally {
      setIsConnecting(false);
    }
  }, [conversation]);

  const stopConversation = useCallback(async () => {
    await conversation.endSession();
    setShowPanel(false);
  }, [conversation]);

  const isConnected = conversation.status === 'connected';
  const isSpeaking = conversation.isSpeaking;

  return (
    <>
      {/* Floating Voice Button */}
      {!showPanel && (
        <Button
          onClick={startConversation}
          disabled={isConnecting}
          className={`fixed bottom-24 right-4 z-50 h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-all duration-300 ${className}`}
          size="icon"
          aria-label="Start voice assistant"
        >
          {isConnecting ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Mic className="h-6 w-6" />
          )}
        </Button>
      )}

      {/* Voice Assistant Panel */}
      {showPanel && (
        <div className="fixed bottom-24 right-4 z-50 bg-card border border-border rounded-2xl shadow-2xl p-6 w-72 animate-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-primary" />
              <span className="font-semibold text-foreground">Voice Assistant</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={stopConversation}
              aria-label="Close voice assistant"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Status Indicator */}
          <div className="flex flex-col items-center gap-4 py-4">
            {/* Animated Speaking Indicator */}
            <div 
              className={`relative h-24 w-24 rounded-full flex items-center justify-center transition-all duration-300 ${
                isSpeaking 
                  ? 'bg-primary/20' 
                  : isConnected 
                    ? 'bg-green-500/20' 
                    : 'bg-muted'
              }`}
            >
              {/* Ripple effect when speaking */}
              {isSpeaking && (
                <>
                  <div className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
                  <div className="absolute inset-2 rounded-full bg-primary/20 animate-pulse" />
                </>
              )}
              
              {isConnecting ? (
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
              ) : isSpeaking ? (
                <Volume2 className="h-10 w-10 text-primary animate-pulse" />
              ) : isConnected ? (
                <Mic className="h-10 w-10 text-green-500" />
              ) : (
                <MicOff className="h-10 w-10 text-muted-foreground" />
              )}
            </div>

            {/* Status Text */}
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">
                {isConnecting 
                  ? 'Connecting...' 
                  : isSpeaking 
                    ? 'Assistant is speaking...'
                    : isConnected 
                      ? 'Listening...'
                      : 'Disconnected'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {isConnected 
                  ? 'Speak naturally to order or ask questions'
                  : 'Click the button below to start'}
              </p>
            </div>
          </div>

          {/* Action Button */}
          <Button
            onClick={isConnected ? stopConversation : startConversation}
            disabled={isConnecting}
            variant={isConnected ? "destructive" : "default"}
            className="w-full"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : isConnected ? (
              <>
                <MicOff className="h-4 w-4 mr-2" />
                End Conversation
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 mr-2" />
                Start Conversation
              </>
            )}
          </Button>
        </div>
      )}
    </>
  );
};

export default VoiceAssistant;
