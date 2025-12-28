import React, { useState, useCallback } from "react";
import { useConversation } from "@elevenlabs/react";
import { supabase } from "@/integrations/supabase/cloudClient";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { toast } from "sonner";

export function RufusVoiceAgent() {
  const [isConnecting, setIsConnecting] = useState(false);
  const [enabled, setEnabled] = useState(() => {
    const stored = localStorage.getItem("rufus-enabled");
    return stored === null ? true : stored === "true";
  });

  // Listen for storage changes (from Settings page)
  React.useEffect(() => {
    const handler = () => {
      const stored = localStorage.getItem("rufus-enabled");
      setEnabled(stored === null ? true : stored === "true");
    };
    window.addEventListener("storage", handler);
    // Also listen for same-tab changes
    const interval = setInterval(handler, 500);
    return () => {
      window.removeEventListener("storage", handler);
      clearInterval(interval);
    };
  }, []);

  const conversation = useConversation({
    onConnect: () => {
      console.log("Connected to Rufus");
      toast.success("Rufus is ready to help!");
    },
    onDisconnect: () => {
      console.log("Disconnected from Rufus");
    },
    onMessage: (message) => {
      console.log("Message from Rufus:", message);
    },
    onError: (error) => {
      console.error("Rufus error:", error);
      toast.error("Connection error. Please try again.");
    },
  });

  const startConversation = useCallback(async () => {
    setIsConnecting(true);
    try {
      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({ audio: true });

      // Get token from backend function
      const { data, error } = await supabase.functions.invoke(
        "elevenlabs-conversation-token"
      );

      if (error) {
        // supabase-js wraps non-2xx responses as FunctionsHttpError with a Response in error.context
        const res = (error as any)?.context as Response | undefined;
        if (res) {
          try {
            const maybeJson = await res.clone().json();
            const msg =
              (maybeJson?.error as string | undefined) ||
              (maybeJson?.message as string | undefined) ||
              error.message;
            const hint = maybeJson?.hint as string | undefined;
            throw new Error(hint ? `${msg} (${hint})` : msg);
          } catch {
            // fallback to the generic error message
          }
        }
        throw new Error(error.message || "Failed to get conversation token");
      }

      if (!data?.token) {
        throw new Error("No token received");
      }

      // Start the conversation with WebRTC
      await conversation.startSession({
        conversationToken: data.token,
        connectionType: "webrtc",
      });

    } catch (error) {
      console.error("Failed to start conversation:", error);
      if (error instanceof Error && error.name === "NotAllowedError") {
        toast.error("Microphone access required. Please enable it in your browser settings.");
      } else {
        toast.error(error instanceof Error ? error.message : "Failed to connect to Rufus");
      }
    } finally {
      setIsConnecting(false);
    }
  }, [conversation]);

  const stopConversation = useCallback(async () => {
    await conversation.endSession();
    toast.info("Conversation ended");
  }, [conversation]);

  const isConnected = conversation.status === "connected";

  if (!enabled) return null;

  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">
      {/* Status indicator */}
      {isConnected && (
        <div className="bg-background/95 backdrop-blur-sm border border-border rounded-lg px-4 py-2 shadow-lg flex items-center gap-2">
          <Volume2 
            className={`h-4 w-4 ${conversation.isSpeaking ? 'text-primary animate-pulse' : 'text-muted-foreground'}`} 
          />
          <span className="text-sm text-foreground">
            {conversation.isSpeaking ? "Rufus is speaking..." : "Listening..."}
          </span>
        </div>
      )}

      {/* Main button */}
      <Button
        onClick={isConnected ? stopConversation : startConversation}
        disabled={isConnecting}
        size="lg"
        className={`rounded-full h-14 w-14 shadow-lg transition-all duration-300 ${
          isConnected 
            ? 'bg-destructive hover:bg-destructive/90' 
            : 'bg-primary hover:bg-primary/90'
        }`}
      >
        {isConnecting ? (
          <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : isConnected ? (
          <MicOff className="h-6 w-6" />
        ) : (
          <Mic className="h-6 w-6" />
        )}
      </Button>

      {/* Label */}
      {!isConnected && !isConnecting && (
        <span className="text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded">
          Talk to Rufus
        </span>
      )}
    </div>
  );
}
