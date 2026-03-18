"use client";

import { useTheme } from "next-themes";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { rust } from "@codemirror/lang-rust";
import { go } from "@codemirror/lang-go";

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  language: string;
  className?: string;
};

export function CodeEditor({ value, onChange, language, className }: CodeEditorProps) {
  const { theme } = useTheme();
  
  // Dynamically select extension
  const getLanguageExtension = () => {
    switch (language.toLowerCase()) {
      case "javascript":
      case "typescript":
        return [javascript({ typescript: language.toLowerCase() === "typescript" })];
      case "python":
        return [python()];
      case "rust":
        return [rust()];
      case "go":
        return [go()];
      default:
        return [];
    }
  };

  return (
    <div className={`border rounded-lg overflow-hidden flex flex-col w-full h-full min-h-[300px] ${className || ""}`}>
      <CodeMirror
        value={value}
        height="100%"
        className="flex-1"
        theme="dark"
        extensions={getLanguageExtension()}
        onChange={(val) => onChange(val)}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLine: true,
          bracketMatching: true,
        }}
      />
    </div>
  );
}
