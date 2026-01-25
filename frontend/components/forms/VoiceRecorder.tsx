"use client";

import * as React from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { transcribeAudio, synthesizeDescription } from "@/lib/api-client";
import { toast } from "sonner";

export interface VoiceRecorderProps {
  onTranscriptionComplete: (
    transcription: string,
    synthesized: string,
    questions?: string[]
  ) => void;
  onError?: (error: string) => void;
  context: "meal" | "activity";
  disabled?: boolean;
  className?: string;
}

type RecordingState = "idle" | "recording" | "processing" | "error";

export function VoiceRecorder({
  onTranscriptionComplete,
  onError,
  context,
  disabled = false,
  className,
}: VoiceRecorderProps) {
  const [state, setState] = React.useState<RecordingState>("idle");
  const [mediaRecorder, setMediaRecorder] = React.useState<MediaRecorder | null>(
    null
  );
  const [audioChunks, setAudioChunks] = React.useState<Blob[]>([]);
  const [recordingDuration, setRecordingDuration] = React.useState(0);
  const intervalRef = React.useRef<NodeJS.Timeout | null>(null);

  // Request microphone permission and initialize MediaRecorder
  const initializeRecorder = React.useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/ogg")
          ? "audio/ogg"
          : "audio/mp4",
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        // Stop all tracks to release microphone
        stream.getTracks().forEach((track) => track.stop());

        if (chunks.length === 0) {
          setState("error");
          onError?.("No audio data recorded");
          return;
        }

        const audioBlob = new Blob(chunks, { type: recorder.mimeType });
        await processAudio(audioBlob);
      };

      setMediaRecorder(recorder);
      setAudioChunks([]);
      return recorder;
    } catch (error: any) {
      console.error("Error initializing recorder:", error);
      setState("error");
      const errorMessage =
        error.name === "NotAllowedError"
          ? "Permiso de micrófono denegado. Por favor, permite el acceso al micrófono en la configuración del navegador."
          : error.name === "NotFoundError"
          ? "No se encontró ningún micrófono. Por favor, conecta un micrófono e intenta nuevamente."
          : "Error al acceder al micrófono. Por favor, intenta nuevamente.";
      onError?.(errorMessage);
      toast.error(errorMessage);
      return null;
    }
  }, [onError]);

  const processAudio = async (audioBlob: Blob) => {
    setState("processing");
    try {
      // Create File from Blob
      const filename = `recording-${Date.now()}.${audioBlob.type.includes("webm") ? "webm" : audioBlob.type.includes("ogg") ? "ogg" : "mp4"}`;
      const audioFile = new File([audioBlob], filename, {
        type: audioBlob.type,
      });

      // Step 1: Transcribe audio
      const { transcription } = await transcribeAudio(audioFile);

      // Step 2: Synthesize description
      const { description, questions } = await synthesizeDescription(
        transcription,
        context
      );

      // Call callback with results
      onTranscriptionComplete(transcription, description, questions);
      setState("idle");
      setRecordingDuration(0);
    } catch (error: any) {
      console.error("Error processing audio:", error);
      setState("error");
      const errorMessage =
        error.message || "Error al procesar el audio. Por favor, intenta nuevamente.";
      onError?.(errorMessage);
      toast.error(errorMessage);
    }
  };

  const startRecording = async () => {
    if (disabled) return;

    const recorder = await initializeRecorder();
    if (!recorder) return;

    setAudioChunks([]);
    setRecordingDuration(0);
    setState("recording");

    // Start recording
    recorder.start(1000); // Collect data every second

    // Start duration counter
    intervalRef.current = setInterval(() => {
      setRecordingDuration((prev) => prev + 1);
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorder && state === "recording") {
      mediaRecorder.stop();
      setState("processing");
    }

    // Clear interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (mediaRecorder) {
        mediaRecorder.stream?.getTracks().forEach((track) => track.stop());
      }
    };
  }, [mediaRecorder]);

  const isRecording = state === "recording";
  const isProcessing = state === "processing";
  const isIdle = state === "idle";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {isIdle && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={startRecording}
          disabled={disabled}
          className="gap-2"
        >
          <Mic className="h-4 w-4" />
          <span>Grabar audio</span>
        </Button>
      )}

      {isRecording && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={stopRecording}
            className="gap-2"
          >
            <Square className="h-4 w-4" />
            <span>Detener</span>
          </Button>
          <div className="flex items-center gap-2 text-sm text-neutral-600">
            <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            <span>{formatDuration(recordingDuration)}</span>
          </div>
        </div>
      )}

      {isProcessing && (
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Procesando audio...</span>
        </div>
      )}
    </div>
  );
}

