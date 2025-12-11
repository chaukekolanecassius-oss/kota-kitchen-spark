import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { captureScreen } from '@/utils/screenCapture';
import { toast } from '@/hooks/use-toast';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

export const useVoiceAssistant = () => {
  const [state, setState] = useState<VoiceState>('idle');
  const [isActive, setIsActive] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [conversationHistory, setConversationHistory] = useState<Message[]>([]);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);

  // Initialize speech recognition
  const initSpeechRecognition = useCallback(() => {
    if (typeof window === 'undefined') return null;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.error('Speech recognition not supported');
      return null;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-ZA'; // South African English, will still recognize other languages

    recognition.onresult = (event: any) => {
      const last = event.results.length - 1;
      const text = event.results[last][0].transcript;
      setTranscript(text);

      if (event.results[last].isFinal) {
        handleUserSpeech(text);
      }
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error !== 'no-speech') {
        setState('idle');
        isListeningRef.current = false;
      }
    };

    recognition.onend = () => {
      if (isListeningRef.current && state === 'listening') {
        // Restart if we're still supposed to be listening
        try {
          recognition.start();
        } catch (e) {
          console.log('Recognition restart failed');
        }
      }
    };

    return recognition;
  }, [state]);

  // Handle user speech and get AI response
  const handleUserSpeech = useCallback(async (userText: string) => {
    if (!userText.trim()) return;

    setState('processing');
    isListeningRef.current = false;

    // Stop listening while processing
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }

    try {
      // Capture current screen
      const screenshot = await captureScreen();

      // Add user message to history
      const newHistory = [...conversationHistory, { role: 'user' as const, content: userText }];
      setConversationHistory(newHistory);

      // Get AI response
      const { data: aiData, error: aiError } = await supabase.functions.invoke('ai-voice-chat', {
        body: {
          message: userText,
          screenshot,
          conversationHistory: newHistory.slice(-10), // Keep last 10 messages for context
        }
      });

      if (aiError) throw aiError;

      const aiResponse = aiData.response;

      // Add AI response to history
      setConversationHistory(prev => [...prev, { role: 'assistant', content: aiResponse }]);

      // Convert to speech
      setState('speaking');
      await speakResponse(aiResponse);

    } catch (error) {
      console.error('Error processing speech:', error);
      toast({
        title: 'Voice Assistant Error',
        description: 'Sorry, I had trouble processing that. Please try again.',
        variant: 'destructive',
      });
      setState('idle');
    }
  }, [conversationHistory]);

  // Text to speech
  const speakResponse = useCallback(async (text: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('text-to-speech', {
        body: { text }
      });

      if (error) throw error;

      // Play audio
      const audioSrc = `data:audio/mpeg;base64,${data.audioContent}`;
      
      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(audioSrc);
      audioRef.current = audio;

      audio.onended = () => {
        setState('listening');
        startListening();
      };

      audio.onerror = () => {
        console.error('Audio playback error');
        setState('listening');
        startListening();
      };

      await audio.play();

    } catch (error) {
      console.error('TTS error:', error);
      // Fall back to browser TTS
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => {
        setState('listening');
        startListening();
      };
      speechSynthesis.speak(utterance);
    }
  }, []);

  // Start listening
  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      recognitionRef.current = initSpeechRecognition();
    }

    if (recognitionRef.current) {
      try {
        isListeningRef.current = true;
        setState('listening');
        setTranscript('');
        recognitionRef.current.start();
      } catch (e) {
        console.error('Failed to start recognition:', e);
      }
    }
  }, [initSpeechRecognition]);

  // Stop listening
  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setState('idle');
  }, []);

  // Activate voice assistant
  const activate = useCallback(async () => {
    setIsActive(true);
    
    // Play greeting
    setState('speaking');
    const greeting = "Hi! I'm Khosi, your Kota Kings assistant. How can I help you today?";
    setConversationHistory([{ role: 'assistant', content: greeting }]);
    await speakResponse(greeting);
  }, [speakResponse]);

  // Deactivate voice assistant
  const deactivate = useCallback(() => {
    setIsActive(false);
    stopListening();
    
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    
    speechSynthesis.cancel();
    setConversationHistory([]);
    setTranscript('');
    setState('idle');
  }, [stopListening]);

  return {
    state,
    isActive,
    transcript,
    conversationHistory,
    activate,
    deactivate,
    startListening,
    stopListening,
  };
};
