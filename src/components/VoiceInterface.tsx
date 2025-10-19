import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { RealtimeChat } from '@/utils/RealtimeAudio';
import { Mic, MicOff, Phone, PhoneOff } from 'lucide-react';

interface VoiceInterfaceProps {
  orderId: string;
  customerName: string;
  onClose: () => void;
  autoStart?: boolean;
}

const VoiceInterface: React.FC<VoiceInterfaceProps> = ({ orderId, customerName, onClose, autoStart = true }) => {
  const { toast } = useToast();
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const chatRef = useRef<RealtimeChat | null>(null);

  const handleMessage = (event: any) => {
    console.log('Received message:', event);
    
    // Handle different event types
    if (event.type === 'response.audio.delta') {
      setIsSpeaking(true);
    } else if (event.type === 'response.audio.done') {
      setIsSpeaking(false);
    } else if (event.type === 'session.created') {
      console.log('Session created successfully');
    } else if (event.type === 'error') {
      console.error('OpenAI error:', event);
      toast({
        title: "Error",
        description: event.error?.message || 'An error occurred',
        variant: "destructive",
      });
    }
  };

  const startConversation = async () => {
    setIsConnecting(true);
    try {
      chatRef.current = new RealtimeChat(handleMessage, orderId, customerName);
      await chatRef.current.init();
      setIsConnected(true);
      setIsConnecting(false);
      
      toast({
        title: "Connected! 🎉",
        description: "Cassius is ready to confirm your order. Start speaking!",
      });
    } catch (error) {
      console.error('Error starting conversation:', error);
      setIsConnecting(false);
      toast({
        title: "Connection Error",
        description: error instanceof Error ? error.message : 'Failed to start conversation',
        variant: "destructive",
      });
    }
  };

  const endConversation = () => {
    chatRef.current?.disconnect();
    setIsConnected(false);
    setIsSpeaking(false);
    onClose();
    
    toast({
      title: "Call Ended",
      description: "Thank you for confirming your order!",
    });
  };

  useEffect(() => {
    // Auto-start conversation on mount if enabled
    if (autoStart && !isConnected && !isConnecting) {
      startConversation();
    }
    return () => chatRef.current?.disconnect();
  }, [autoStart]);

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-center flex items-center justify-center gap-2">
          <Phone className="w-5 h-5" />
          Voice Order Confirmation
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center space-y-2">
          <p className="text-muted-foreground">
            {!isConnected 
              ? "Click below to start a voice call with Cassius to confirm your order details."
              : isSpeaking 
                ? "Cassius is speaking..."
                : "You can speak now..."}
          </p>
          
          {isConnected && (
            <div className="flex justify-center">
              {isSpeaking ? (
                <MicOff className="w-12 h-12 text-muted-foreground animate-pulse" />
              ) : (
                <Mic className="w-12 h-12 text-kota-red animate-pulse" />
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          {!isConnected ? (
            <Button 
              onClick={startConversation}
              disabled={isConnecting}
              className="w-full bg-kota-red hover:bg-kota-red/90 text-white"
              size="lg"
            >
              {isConnecting ? (
                <>
                  <Phone className="w-4 h-4 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Phone className="w-4 h-4 mr-2" />
                  Start Voice Call
                </>
              )}
            </Button>
          ) : (
            <Button 
              onClick={endConversation}
              variant="destructive"
              className="w-full"
              size="lg"
            >
              <PhoneOff className="w-4 h-4 mr-2" />
              End Call
            </Button>
          )}
          
          {!isConnected && (
            <Button 
              onClick={onClose}
              variant="outline"
              className="w-full"
            >
              Skip Voice Call
            </Button>
          )}
        </div>

        <p className="text-xs text-center text-muted-foreground">
          Cassius will speak both English and Sepedi. Choose your preferred language during the call.
        </p>
      </CardContent>
    </Card>
  );
};

export default VoiceInterface;
