import { supabase } from "@/integrations/supabase/client";

export class AudioRecorder {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;

  constructor(private onAudioData: (audioData: Float32Array) => void) {}

  async start() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      
      this.audioContext = new AudioContext({
        sampleRate: 24000,
      });
      
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);
      
      this.processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        this.onAudioData(new Float32Array(inputData));
      };
      
      this.source.connect(this.processor);
      this.processor.connect(this.audioContext.destination);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      throw error;
    }
  }

  stop() {
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

export class RealtimeChat {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private audioEl: HTMLAudioElement;
  private recorder: AudioRecorder | null = null;

  constructor(
    private onMessage: (message: any) => void,
    private orderId: string,
    private customerName: string
  ) {
    this.audioEl = document.createElement("audio");
    this.audioEl.autoplay = true;
    this.audioEl.setAttribute('playsinline', 'true');
    this.audioEl.muted = false;
    // Keep the element in the DOM to satisfy autoplay policies
    this.audioEl.style.position = 'fixed';
    this.audioEl.style.left = '-9999px';
    this.audioEl.style.width = '1px';
    this.audioEl.style.height = '1px';
    this.audioEl.style.opacity = '0';
    document.body.appendChild(this.audioEl);
  }

  async init() {
    try {
      console.log('Initializing voice chat...');
      
      // Get ephemeral token from our Supabase Edge Function
      const { data, error } = await supabase.functions.invoke("openai-realtime-token", {
        body: { orderId: this.orderId, customerName: this.customerName }
      });

      if (error) throw error;
      
      if (!data.client_secret?.value) {
        throw new Error("Failed to get ephemeral token");
      }

      const EPHEMERAL_KEY = data.client_secret.value;
      console.log('Got ephemeral token');

      // Create peer connection
      this.pc = new RTCPeerConnection();

      // Set up remote audio
      this.pc.ontrack = e => {
        console.log('Received audio track');
        this.audioEl.srcObject = e.streams[0];
        const playPromise = this.audioEl.play();
        if (playPromise !== undefined) {
          playPromise.catch(err => {
            console.warn('Audio autoplay blocked, waiting for user gesture to start playback.', err);
          });
        }
      };

      // Add local audio track
      const ms = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.pc.addTrack(ms.getTracks()[0]);
      console.log('Added local audio track');

      // Set up data channel
      this.dc = this.pc.createDataChannel("oai-events");
      this.dc.addEventListener("open", () => {
        console.log('Data channel opened');
      });
      this.dc.addEventListener("message", (e) => {
        try {
          const event = JSON.parse(e.data);
          console.log("Received event:", event);
          // When session is ready, enforce config and proactively greet
          if (event.type === 'session.created') {
            try {
              this.dc?.send(JSON.stringify({
                type: 'session.update',
                session: {
                  modalities: ['audio', 'text'],
                  voice: 'alloy',
                  input_audio_format: 'pcm16',
                  output_audio_format: 'pcm16',
                  turn_detection: {
                    type: 'server_vad',
                    threshold: 0.5,
                    prefix_padding_ms: 300,
                    silence_duration_ms: 800,
                    create_response: true,
                    interrupt_response: true
                  }
                }
              }));
              // Ask the model to start with the bilingual greeting and confirmation flow
              this.dc?.send(JSON.stringify({
                type: 'response.create',
                response: {
                  instructions: 'Please greet the customer now per the system prompt (bilingual greeting) and begin confirming their details.'
                }
              }));
              // Attempt to resume audio playback (in case of autoplay policies)
              this.audioEl.play().catch(() => {/* ignore, will resolve on user gesture */});
            } catch (sendErr) {
              console.error('Failed to send session setup events:', sendErr);
            }
          }
          this.onMessage(event);
        } catch (parseErr) {
          console.warn('Non-JSON event received:', e.data);
        }
      });

      // Create and set local description
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      console.log('Created offer');

      // Connect to OpenAI's Realtime API
      const baseUrl = "https://api.openai.com/v1/realtime";
      const model = "gpt-4o-realtime-preview-2024-12-17";
      const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${EPHEMERAL_KEY}`,
          "Content-Type": "application/sdp"
        },
      });

      if (!sdpResponse.ok) {
        throw new Error('Failed to connect to OpenAI Realtime API');
      }

      const answer = {
        type: "answer" as RTCSdpType,
        sdp: await sdpResponse.text(),
      };
      
      await this.pc.setRemoteDescription(answer);
      console.log("WebRTC connection established");

    } catch (error) {
      console.error("Error initializing chat:", error);
      throw error;
    }
  }

  disconnect() {
    this.recorder?.stop();
    this.dc?.close();
    this.pc?.close();
    console.log('Voice chat disconnected');
  }
}
