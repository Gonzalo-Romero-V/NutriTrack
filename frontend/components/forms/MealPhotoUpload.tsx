"use client";

import * as React from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { VoiceRecorder } from "./VoiceRecorder";
import { VoiceResult } from "./VoiceResult";

export interface MealPhotoWithDescription {
  file: File;
  description: string;
}

export interface MealPhotoUploadProps {
  photos: MealPhotoWithDescription[];
  onPhotosChange: (photos: MealPhotoWithDescription[]) => void;
  accept?: string;
  maxSize?: number; // in MB
  label?: string;
  helperText?: string;
}

export function MealPhotoUpload({
  photos,
  onPhotosChange,
  accept = "image/*",
  maxSize = 5,
  label = "Subir fotos",
  helperText,
}: MealPhotoUploadProps) {
  const [isDragging, setIsDragging] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [voiceResults, setVoiceResults] = React.useState<Record<number, {
    transcription: string;
    synthesized: string;
    questions?: string[];
  }>>({});

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const validateFile = (file: File): string | null => {
    if (maxSize && file.size > maxSize * 1024 * 1024) {
      return `El archivo es demasiado grande. Máximo ${maxSize}MB`;
    }
    return null;
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    const validFiles: File[] = [];
    const errors: string[] = [];

    droppedFiles.forEach((file) => {
      const error = validateFile(file);
      if (error) {
        errors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      alert(errors.join("\n"));
    }

    if (validFiles.length > 0) {
      const newPhotos: MealPhotoWithDescription[] = validFiles.map((file) => ({
        file,
        description: "",
      }));
      onPhotosChange([...photos, ...newPhotos]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const validFiles: File[] = [];
    const errors: string[] = [];

    selectedFiles.forEach((file) => {
      const error = validateFile(file);
      if (error) {
        errors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      alert(errors.join("\n"));
    }

    if (validFiles.length > 0) {
      const newPhotos: MealPhotoWithDescription[] = validFiles.map((file) => ({
        file,
        description: "",
      }));
      onPhotosChange([...photos, ...newPhotos]);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    onPhotosChange(newPhotos);
  };

  const updateDescription = (index: number, description: string) => {
    const newPhotos = [...photos];
    newPhotos[index] = { ...newPhotos[index], description };
    onPhotosChange(newPhotos);
  };

  const handleVoiceComplete = (
    index: number,
    transcription: string,
    synthesized: string,
    questions?: string[]
  ) => {
    setVoiceResults((prev) => ({
      ...prev,
      [index]: { transcription, synthesized, questions },
    }));
  };

  const handleVoiceAccept = (index: number, description: string) => {
    updateDescription(index, description);
    // Clear voice result after accepting
    setVoiceResults((prev) => {
      const newResults = { ...prev };
      delete newResults[index];
      return newResults;
    });
  };

  const handleVoiceEdit = (index: number, description: string) => {
    updateDescription(index, description);
  };

  const handleVoiceReject = (index: number) => {
    // Clear voice result
    setVoiceResults((prev) => {
      const newResults = { ...prev };
      delete newResults[index];
      return newResults;
    });
  };

  const createPreviewUrl = (file: File): string => {
    return URL.createObjectURL(file);
  };

  return (
    <div className="space-y-4">
      {label && (
        <label className="text-sm font-medium text-neutral-900">{label}</label>
      )}

      {/* Drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors",
          isDragging
            ? "border-primary-500 bg-primary-50"
            : "border-neutral-300 bg-neutral-50 hover:border-neutral-400"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        <Upload className="mb-4 h-12 w-12 text-neutral-500" />
        <p className="mb-2 text-sm font-medium text-neutral-800">
          Arrastra fotos aquí o haz click para seleccionar
        </p>
        <p className="mb-4 text-xs text-neutral-600">
          Formatos: JPG, PNG (máx {maxSize}MB cada una)
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
        >
          Seleccionar fotos
        </Button>
      </div>

      {/* Preview with descriptions */}
      {photos.length > 0 && (
        <div className="space-y-4">
          {photos.map((photo, index) => {
            const previewUrl = createPreviewUrl(photo.file);
            return (
              <div
                key={index}
                className="rounded-lg border border-neutral-200 p-4 space-y-3"
              >
                <div className="relative group">
                  <div className="aspect-square overflow-hidden rounded-lg border border-neutral-200 max-w-xs">
                    <img
                      src={previewUrl}
                      alt={photo.file.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute right-2 top-2 rounded-full bg-error-500 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor={`description-${index}`} className="text-sm">
                      Descripción (opcional)
                    </Label>
                    <VoiceRecorder
                      context="meal"
                      onTranscriptionComplete={(transcription, synthesized, questions) =>
                        handleVoiceComplete(index, transcription, synthesized, questions)
                      }
                      onError={(error) => {
                        console.error("Voice recording error:", error);
                      }}
                    />
                  </div>
                  <Textarea
                    id={`description-${index}`}
                    placeholder="Ej: Desayuno con frutas y yogurt"
                    value={photo.description}
                    onChange={(e) =>
                      updateDescription(index, e.target.value)
                    }
                    maxLength={500}
                    rows={2}
                    className="resize-none"
                  />
                  <p className="text-xs text-neutral-500">
                    {photo.description.length}/500 caracteres
                  </p>
                  
                  {/* Voice Result */}
                  {voiceResults[index] && (
                    <VoiceResult
                      transcription={voiceResults[index].transcription}
                      synthesized={voiceResults[index].synthesized}
                      questions={voiceResults[index].questions}
                      onAccept={(description) => handleVoiceAccept(index, description)}
                      onEdit={(description) => handleVoiceEdit(index, description)}
                      onReject={() => handleVoiceReject(index)}
                      context="meal"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {helperText && (
        <p className="text-sm text-neutral-600">{helperText}</p>
      )}
    </div>
  );
}

