"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useDebounce } from "use-debounce";
import { Search, Code2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { SubmissionCard } from "@/components/submission-card";
import { InfiniteScroll } from "@/components/infinite-scroll";
import { LANGUAGES } from "@/lib/constants";
import type { SubmissionWithAuthor } from "@/types";

type FeedData = {
  submissions: SubmissionWithAuthor[];
  nextCursor: string | null;
};

export function FeedClient({ initialData }: { initialData: FeedData }) {
  const [submissions, setSubmissions] = useState<SubmissionWithAuthor[]>(initialData.submissions);
  const [cursor, setCursor] = useState<string | null>(initialData.nextCursor);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(!!initialData.nextCursor);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch] = useDebounce(searchTerm, 400);
  const [status, setStatus] = useState("ALL");
  const [language, setLanguage] = useState("ALL");
  const [sort, setSort] = useState("recent");

  // Fetch logic
  const fetchSubmissions = useCallback(async (reset: boolean = false) => {
    setIsLoading(true);
    try {
      const currentCursor = reset ? null : cursor;
      const params = new URLSearchParams();
      if (currentCursor) params.append("cursor", currentCursor);
      if (status !== "ALL") params.append("status", status);
      if (language !== "ALL") params.append("language", language);
      params.append("sort", sort);

      const res = await fetch(`/api/submissions?${params.toString()}`);
      const json = await res.json();

      if (res.ok && json.data) {
        setSubmissions(prev => reset ? json.data.submissions : [...prev, ...json.data.submissions]);
        setCursor(json.data.nextCursor);
        setHasMore(!!json.data.nextCursor);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [cursor, status, language, sort]);

  // Reset and refetch when Server-side params change (Language, Status, Sort)
  useEffect(() => {
    // Only fetch if it's not the exact initial match, but simple approach:
    // Just reset when filters change. Exclude initial mount to avoid double fetch.
    const isInitial = status === "ALL" && language === "ALL" && sort === "recent" && submissions.length === initialData.submissions.length;
    if (!isInitial) {
      fetchSubmissions(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, language, sort]);

  // Client-side filtering by title
  const filteredSubmissions = submissions.filter((sub) => {
    if (!debouncedSearch) return true;
    return sub.title.toLowerCase().includes(debouncedSearch.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por título..."
            className="pl-9 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Tabs value={status} onValueChange={setStatus} className="w-full sm:w-auto">
            <TabsList className="grid w-full grid-cols-3 sm:w-auto sm:flex">
              <TabsTrigger value="ALL">Todos</TabsTrigger>
              <TabsTrigger value="OPEN">Abertos</TabsTrigger>
              <TabsTrigger value="RESOLVED">Resolvidos</TabsTrigger>
            </TabsList>
          </Tabs>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="flex-1 sm:flex-none">
                {language === "ALL" ? "Linguagem" : language}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup value={language} onValueChange={setLanguage}>
                <DropdownMenuRadioItem value="ALL">Todas</DropdownMenuRadioItem>
                {LANGUAGES.map((lang) => (
                  <DropdownMenuRadioItem key={lang} value={lang}>{lang}</DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-[140px]">
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recentes</SelectItem>
              <SelectItem value="popular">Populares</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Empty State */}
      {filteredSubmissions.length === 0 && !isLoading && (
        <div className="flex flex-col items-center justify-center p-12 mt-8 border rounded-xl border-dashed bg-muted/20 text-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Code2 className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-bold mb-2">Nenhuma submission ainda.</h3>
          <p className="text-muted-foreground max-w-sm mb-6">
            Seja o primeiro! Compartilhe o seu código e receba feedback focado da comunidade.
          </p>
          <Button asChild>
            <Link href="/submit">Submeter código</Link>
          </Button>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSubmissions.map((sub) => (
          <SubmissionCard key={sub.id} submission={sub} />
        ))}
        {isLoading && Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[200px] w-full rounded-xl" />
        ))}
      </div>

      {/* Infinite Scroll Trigger */}
      {hasMore && <InfiniteScroll hasMore={hasMore} isLoading={isLoading} onLoadMore={() => fetchSubmissions()} />}
    </div>
  );
}
