"use client";

import * as React from "react";
import { Check, X, Edit2, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { editDescription } from "@/lib/api-client";
import { toast } from "sonner";

export interface VoiceResultProps {
  transcription: string;
  synthesized: string;
  questions?: string[];
  onAccept: (description: string) => void;
  onEdit: (description: string) => void;
  onReject: () => void;
  context?: "meal" | "activity";
  className?: string;
}

export function VoiceResult({
  transcription,
  synthesized,
  questions,
  onAccept,
  onEdit,
  onReject,
  context = "meal",
  className,
}: VoiceResultProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [editedDescription, setEditedDescription] = React.useState(synthesized);
  const [showTranscription, setShowTranscription] = React.useState(false);
  const [showCommandInput, setShowCommandInput] = React.useState(false);
  const [command, setCommand] = React.useState("");
  const [isProcessingCommand, setIsProcessingCommand] = React.useState(false);

  React.useEffect(() => {
    setEditedDescription(synthesized);
  }, [synthesized]);

  const handleAccept = () => {
    // Accept the current edited description if editing, otherwise accept synthesized
    onAccept(isEditing ? editedDescription : synthesized);
  };

  const handleEdit = () => {
    if (isEditing) {
      // Save edited description
      onEdit(editedDescription);
      setIsEditing(false);
    } else {
      // Enter edit mode
      setIsEditing(true);
    }
  };

  const handleReject = () => {
    setIsEditing(false);
    setShowCommandInput(false);
    setCommand("");
    setEditedDescription(synthesized);
    onReject();
  };

  const handleCommandSubmit = async () => {
    if (!command.trim()) {
      toast.error("Por favor ingresa un comando");
      return;
    }

    setIsProcessingCommand(true);
    try {
      const currentDescription = isEditing ? editedDescription : synthesized;
      const result = await editDescription(currentDescription, command.trim(), context);
      setEditedDescription(result.description);
      setIsEditing(true);
      setShowCommandInput(false);
      setCommand("");
      toast.success("Descripción mejorada con éxito");
    } catch (error: any) {
      toast.error(error.message || "Error al procesar el comando");
    } finally {
      setIsProcessingCommand(false);
    }
  };

  return (
    <Card className={cn("mt-4", className)}>
      <CardContent className="pt-6 space-y-4">
        {/* Synthesized Description */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-neutral-900">
              Descripción sintetizada por IA
            </label>
            <span className="text-xs text-neutral-500 bg-primary-50 text-primary-700 px-2 py-1 rounded">
              Sugerencia
            </span>
          </div>
          {isEditing ? (
            <Textarea
              value={editedDescription}
              onChange={(e) => setEditedDescription(e.target.value)}
              rows={4}
              className="resize-none"
              placeholder="Edita la descripción..."
            />
          ) : (
            <div className="p-3 bg-primary-50 border border-primary-200 rounded-lg">
              <p className="text-sm text-neutral-800 whitespace-pre-wrap">
                {editedDescription || synthesized}
              </p>
            </div>
          )}
        </div>

        {/* Questions (if any) */}
        {questions && questions.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-900">
              Preguntas de la IA
            </label>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <ul className="space-y-1">
                {questions.map((question, index) => (
                  <li key={index} className="text-sm text-neutral-800">
                    • {question}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Original Transcription (collapsible) */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowTranscription(!showTranscription)}
            className="flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            {showTranscription ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            <span>Ver transcripción original</span>
          </button>
          {showTranscription && (
            <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg">
              <p className="text-xs text-neutral-600 whitespace-pre-wrap">
                {transcription}
              </p>
            </div>
          )}
        </div>

        {/* Command Input (for iterative editing) */}
        {!showCommandInput ? (
          <div className="pt-2">
            <Button
              type="button"
              onClick={() => setShowCommandInput(true)}
              variant="outline"
              size="sm"
              className="gap-2 w-full"
            >
              <Sparkles className="h-4 w-4" />
              <span>Mejorar con comando</span>
            </Button>
            <p className="text-xs text-neutral-500 mt-1">
              Ejemplos: "resume", "mejora", "omite la parte de...", "agrega..."
            </p>
          </div>
        ) : (
          <div className="space-y-2 pt-2">
            <Input
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Ej: resume, mejora, omite la parte de..."
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleCommandSubmit();
                }
              }}
              disabled={isProcessingCommand}
            />
            <div className="flex gap-2">
              <Button
                type="button"
                onClick={handleCommandSubmit}
                size="sm"
                className="gap-2 flex-1"
                disabled={isProcessingCommand || !command.trim()}
              >
                <Sparkles className="h-4 w-4" />
                <span>{isProcessingCommand ? "Procesando..." : "Aplicar"}</span>
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setShowCommandInput(false);
                  setCommand("");
                }}
                variant="ghost"
                size="sm"
                disabled={isProcessingCommand}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          <Button
            type="button"
            onClick={handleAccept}
            size="sm"
            className="gap-2"
          >
            <Check className="h-4 w-4" />
            <span>Aceptar</span>
          </Button>
          <Button
            type="button"
            onClick={handleEdit}
            variant="outline"
            size="sm"
            className="gap-2"
          >
            <Edit2 className="h-4 w-4" />
            <span>{isEditing ? "Guardar" : "Editar"}</span>
          </Button>
          <Button
            type="button"
            onClick={handleReject}
            variant="ghost"
            size="sm"
            className="gap-2"
          >
            <X className="h-4 w-4" />
            <span>Rechazar</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

