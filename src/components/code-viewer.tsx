"use client";

import React, { useEffect, useState } from "react";
import { codeToTokensBase } from "shiki";
import { cn } from "@/lib/utils";

type CodeViewerProps = {
  code: string;
  language: string;
  highlightLines?: number[];
  onLineClick?: (lineNumber: number) => void;
  renderBelowLine?: (lineNumber: number) => React.ReactNode;
};

type ThemedToken = { content: string; color?: string; fontStyle?: number };

export function CodeViewer({ code, language, highlightLines = [], onLineClick, renderBelowLine }: CodeViewerProps) {
  const [tokens, setTokens] = useState<ThemedToken[][] | null>(null);

  useEffect(() => {
    let active = true;
    const highlight = async () => {
      try {
        const syntaxTokens = await codeToTokensBase(code, {
          lang: language as any,
          theme: "github-dark",
        });
        if (active) setTokens(syntaxTokens);
      } catch (err) {
        // Fallback to raw lines if highlighting fails (e.g. unknown language)
        const lines = code.split("\n");
        if (active) setTokens(lines.map(l => [{ content: l }]));
      }
    };
    highlight();
    return () => { active = false; };
  }, [code, language]);

  if (!tokens) {
    return (
      <div className="w-full flex items-center justify-center p-8 bg-[#24292e] rounded-lg">
        <span className="text-muted-foreground text-sm">Carregando visualizador de código...</span>
      </div>
    );
  }

  return (
    <div className="relative rounded-lg p-4 bg-[#24292e] shadow-sm select-text text-sm font-mono text-[#e1e4e8] overflow-hidden">
      <div className="w-full h-full overflow-x-auto">
        <div className="flex flex-col min-w-max pb-2">
          {tokens.map((lineTokens, lineIdx) => {
            const lineNumber = lineIdx + 1;
            const isHighlighted = highlightLines.includes(lineNumber);
            
            return (
              <div key={lineNumber} className="flex flex-col">
                {/* Visual Line Background & Hover Area */}
                <div 
                  className={cn(
                    "group relative flex min-h-[1.5rem] items-center px-4 -mx-4 transition-colors hover:bg-slate-800/40",
                    isHighlighted && "bg-yellow-500/20"
                  )}
                >
                  {/* Sticky Line Number area */}
                  <div className="relative w-12 sticky left-0 shrink-0 flex items-center justify-end pr-4 select-none bg-[#24292e] group-hover:bg-[#202428] transition-colors z-10 border-r border-[#3a3f45] mr-4">
                    <span className="text-slate-500">{lineNumber}</span>
                    
                    {/* Add Inline Comment Button */}
                    {onLineClick && (
                      <button
                        onClick={() => onLineClick(lineNumber)}
                        className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-0 text-green-500 hover:text-green-400 font-bold bg-[#24292e] rounded-sm transition-opacity"
                        aria-label={`Comentar na linha ${lineNumber}`}
                      >
                        +
                      </button>
                    )}
                  </div>
                  
                  {/* Actual Source Tokens */}
                  <span className="whitespace-pre flex-1 pb-px pr-4">
                    {lineTokens.length === 0 ? "\n" : lineTokens.map((t, idx) => (
                      <span key={idx} style={{ color: t.color || "inherit" }}>
                        {t.content}
                      </span>
                    ))}
                  </span>
                </div>

                {/* React Content Below Line (Form / Thread) */}
                {renderBelowLine && (
                  <div className="w-full">
                    {renderBelowLine(lineNumber)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
