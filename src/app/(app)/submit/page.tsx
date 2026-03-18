"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, X, Eye, Code2, Loader2, Send, UploadCloud } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CodeEditor } from "@/components/code-editor";
import { CodeViewer } from "@/components/code-viewer";
import { LANGUAGES } from "@/lib/constants";

// Form Schema mirroring Phase 2 API requirements
const submitSchema = z.object({
  title: z.string().min(5, "O título deve ter pelo menos 5 caracteres").max(100, "O título deve ter no máximo 100 caracteres"),
  description: z.string().optional(),
  language: z.enum([...LANGUAGES] as [string, ...string[]], { message: "Selecione uma linguagem" }),
  code: z.string().min(10, "O código deve ter pelo menos 10 caracteres").max(10000, "O código não pode exceder 10000 caracteres"),
  tags: z.array(z.string()).max(5, "No máximo 5 tags permitidas").optional(),
});

type FormData = z.infer<typeof submitSchema>;

export default function SubmitPage() {
  const router = useRouter();
  const [isPreview, setIsPreview] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(submitSchema),
    mode: "onBlur",
    defaultValues: {
      tags: [],
      code: "",
    },
  });

  const watchTags = watch("tags") || [];
  const watchCode = watch("code") || "";
  const watchLanguage = watch("language") || "typescript";

  const handleTagAdd = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const val = tagInput.trim().toLowerCase();
      if (val && !watchTags.includes(val) && watchTags.length < 5) {
        setValue("tags", [...watchTags, val], { shouldValidate: true });
        setTagInput("");
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setValue(
      "tags",
      watchTags.filter((tag) => tag !== tagToRemove),
      { shouldValidate: true }
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsReadingFile(true);
    try {
      const text = await file.text();
      setValue("code", text, { shouldValidate: true });
      
      // Tentar inferir a linguagem pela extensão
      const ext = "." + file.name.split(".").pop()?.toLowerCase();
      // Note: No projeto, LANGUAGES são strings como "typescript", "javascript", etc.
      // Precisamos de um mapeamento simples ou apenas notificar o usuário.
      toast.success("Arquivo carregado com sucesso!");
    } catch (err) {
      toast.error("Erro ao ler o arquivo.");
    } finally {
      setIsReadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (data: FormData) => {
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error?.message || "Ocorreu um erro ao enviar.");
      }

      toast.success("Código submetido! A IA está analisando...", {
        icon: <Send className="w-4 h-4 text-green-500" />,
      });
      
      router.push(`/review/${json.data.id}`);
    } catch (err: any) {
      toast.error(err.message || "Erro de conexão.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Submeter Código</h1>
        <p className="text-muted-foreground mt-2">
          Compartilhe um trecho de código para receber feedback da comunidade e análise avançada da nossa IA.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-card p-6 md:p-8 rounded-xl border shadow-sm">
        {/* Title */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Título</label>
          <Input placeholder="Resumo do que o código faz (ex: Função de Autenticação JWT)" {...register("title")} />
          {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Descrição (Opcional)</label>
          <Textarea 
            placeholder="Forneça contexto extra: por que escreveu isso, em qual parte do projeto se encaixa..."
            className="min-h-[100px]"
            {...register("description")} 
          />
          {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Language */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Linguagem</label>
            <Controller
              name="language"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value || ""}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a linguagem" />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.language && <p className="text-xs text-destructive">{errors.language.message}</p>}
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Tags (Máx 5)</label>
            <div className="flex flex-col gap-2">
              <div className="flex bg-background border rounded-md items-center px-3 py-1 focus-within:ring-1 focus-within:ring-ring gap-2 overflow-x-auto">
                {watchTags.map((tag) => (
                  <span key={tag} className="flex-shrink-0 flex items-center gap-1 bg-secondary text-secondary-foreground px-2 py-0.5 rounded-sm text-xs font-medium">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-destructive">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <Input
                  className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-0 h-8 flex-1 min-w-[120px]"
                  placeholder={watchTags.length < 5 ? "Adicionar tag... (Enter)" : ""}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagAdd}
                  disabled={watchTags.length >= 5}
                />
              </div>
            </div>
            {errors.tags && <p className="text-xs text-destructive">{errors.tags.message}</p>}
          </div>
        </div>

        {/* Code */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium flex items-center gap-2">
              Código Original
            </label>
            <div className="flex gap-2">
              <input
                type="file"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileUpload}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isReadingFile}
                className="h-8 gap-2"
              >
                {isReadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                Carregar Arquivo
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsPreview(!isPreview)}
                className="h-8 gap-2"
              >
                {isPreview ? <Code2 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {isPreview ? "Editar" : "Preview Visual"}
              </Button>
            </div>
          </div>
          
          <div className="relative border rounded-md overflow-hidden bg-background">
            {isPreview ? (
              <CodeViewer code={watchCode} language={watchLanguage} />
            ) : (
              <Controller
                name="code"
                control={control}
                render={({ field }) => (
                  <CodeEditor 
                    value={field.value} 
                    onChange={field.onChange} 
                    language={watchLanguage}
                  />
                )}
              />
            )}
          </div>
          
          <div className="flex items-center justify-between mt-1">
            {errors.code ? (
              <p className="text-xs text-destructive">{errors.code.message}</p>
            ) : (
              <div /> // Placeholder to maintain flex-between
            )}
            <p className="text-xs text-muted-foreground font-mono">
              {watchCode.length} / 10000
            </p>
          </div>
        </div>

        <div className="pt-4 border-t flex justify-end">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando...
              </>
            ) : (
              "Submeter para Revisão"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
