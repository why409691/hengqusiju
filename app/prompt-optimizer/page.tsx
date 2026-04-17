"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";

type Phase = "idle" | "thinking" | "streaming" | "done" | "error";

export default function PromptOptimizerPage() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const runStream = useCallback(async (prompt: string, reqId: number, signal: AbortSignal) => {
    const res = await fetch("/api/optimize-prompt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
      signal,
    });

    if (!res.ok || !res.body) {
      if (reqId !== requestIdRef.current) return;
      setPhase("error");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let firstChunk = true;

    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (signal.aborted || reqId !== requestIdRef.current) {
          await reader.cancel().catch(() => {});
          return;
        }

        const chunk = decoder.decode(value, { stream: true });
        if (chunk.length === 0) continue;

        if (firstChunk) {
          firstChunk = false;
          setPhase("streaming");
        }
        setOutput((prev) => prev + chunk);
      }

      if (signal.aborted || reqId !== requestIdRef.current) return;
      setPhase("done");
    } catch (e) {
      if (signal.aborted || reqId !== requestIdRef.current) return;
      setPhase("error");
    }
  }, []);

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    const nextId = requestIdRef.current + 1;
    requestIdRef.current = nextId;

    setOutput("");
    setPhase("thinking");

    void runStream(trimmed, nextId, ac.signal);
  };

  const isBusy = phase === "thinking" || phase === "streaming";

  return (
    <div className="min-h-screen bg-zinc-50 font-sans dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link
            href="/"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ← 返回首页
          </Link>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            题目一：AI 提示词优化器
          </h1>
          <span className="w-16" aria-hidden />
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-4 py-8">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          输入你的描述
        </p>

        <div className="space-y-3">
          <label htmlFor="prompt" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
            你的描述
          </label>
          <textarea
            id="prompt"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            placeholder="例如：写一个关于程序员与月亮的童话……"
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-zinc-900 shadow-sm outline-none ring-zinc-400 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!input.trim()}
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy ? (phase === "thinking" ? "正在思考…" : "正在输出…") : "生成"}
          </button>
        </div>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">优化结果</h2>
            {phase === "thinking" && (
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                <span className="inline-block size-2 animate-pulse rounded-full bg-amber-500" aria-hidden />
                正在思考
              </span>
            )}
            {phase === "streaming" && (
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                <span className="inline-block size-2 animate-pulse rounded-full bg-emerald-500" aria-hidden />
                正在输出
              </span>
            )}
            {phase === "done" && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">已完成</span>
            )}
            {phase === "error" && (
              <span className="text-xs text-red-600 dark:text-red-400">出错了，请重试</span>
            )}
          </div>
          <div
            className="min-h-[200px] whitespace-pre-wrap rounded-xl bg-zinc-50 p-4 text-left text-sm leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
            aria-live="polite"
          >
            {output.length === 0 && phase !== "thinking" && phase !== "streaming" ? (
              <span className="text-zinc-400">生成内容将显示在此处</span>
            ) : (
              output
            )}
            {(phase === "thinking" || phase === "streaming") && (
              <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-blue-500 align-[-2px]" aria-hidden />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
