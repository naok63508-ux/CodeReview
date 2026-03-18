"use client";

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles } from "lucide-react";
import { useRealtime } from "@/hooks/use-realtime";

type AiAnalysisProps = {
  submissionId?: string;
  fileVersionId?: string;
  initialAnalysis?: string | null;
  isLoading?: boolean;
};

export function AiAnalysis({ submissionId, fileVersionId, initialAnalysis, isLoading: externalLoading }: AiAnalysisProps) {
  const [analysis, setAnalysis] = useState<string | null>(initialAnalysis || null);
  const [loading, setLoading] = useState(externalLoading || false);
  const [fetched, setFetched] = useState(false);

  useRealtime({ submissionId }, {
    onAiReady: (data: any) => {
      if (data.analysis) {
        setAnalysis(data.analysis);
        setLoading(false);
      }
    }
  });

  useEffect(() => {
    if (!analysis && !fetched) {
      handleAnalyze();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis, fetched]);

  const handleAnalyze = async () => {
    setFetched(true);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submissionId ? { submissionId } : { fileVersionId }),
      });
      const data = await res.json();
      if (data.data?.analysis) {
        setAnalysis(data.data.analysis);
      }
    } catch {
      // Ignored for UI component
    } finally {
      setLoading(false);
    }
  };

  // Attempt to extract X/10 score from markdown
  const scoreMatch = analysis?.match(/\b(\d{1,2})\/10\b/);
  const score = scoreMatch ? scoreMatch[1] : null;

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="w-5 h-5 text-purple-500" />
            Análise da IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!analysis) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="w-5 h-5 text-purple-500" />
            Análise da IA
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center p-6 space-y-4">
          <p className="text-sm text-muted-foreground text-center">
            Nenhuma análise automatizada foi realizada para este código ainda.
          </p>
          <Button onClick={handleAnalyze} className="gap-2">
            <Sparkles className="w-4 h-4" />
            Analisar com IA
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="w-5 h-5 text-purple-500" />
            Análise da IA
          </CardTitle>
          {score && (
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-purple-100 text-purple-700 font-bold text-lg">
              {score}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="prose prose-sm prose-slate dark:prose-invert max-w-none">
          <ReactMarkdown>{analysis}</ReactMarkdown>
        </div>
      </CardContent>
    </Card>
  );
}
