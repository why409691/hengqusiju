"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** 素材列表 */
const MEDIA_SOURCES = [
  { id: "a", name: "视频 A", src: "/videos/a.mp4" },
  { id: "b", name: "视频 B", src: "/videos/b.mp4" },
];

/** 时间线片段类型 */
export interface TimelineClip {
  id: string;
  name: string;
  src: string;
  startTime: number;
  endTime: number;
}

function clipLen(c: TimelineClip) {
  return Math.max(0, c.endTime - c.startTime);
}

function newClipFromSource(source: (typeof MEDIA_SOURCES)[number]): TimelineClip {
  return {
    id: `${source.id}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    name: source.name,
    src: source.src,
    startTime: 0,
    endTime: 5,
  };
}

function srcMatchesVideo(video: HTMLVideoElement, src: string) {
  try {
    return new URL(src, typeof window !== "undefined" ? window.location.href : "http://localhost").href === video.currentSrc;
  } catch {
    return video.getAttribute("src") === src;
  }
}

export default function VideoMontagePage() {
  const [clips, setClips] = useState<TimelineClip[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const [playbackProgress, setPlaybackProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const playingRef = useRef(false);
  const clipIndexRef = useRef(0);
  const clipsRef = useRef(clips);
  clipsRef.current = clips;

  const dragClipIdRef = useRef<string | null>(null);

  const totalDuration = useMemo(
    () => clips.reduce((s, c) => s + clipLen(c), 0),
    [clips],
  );

  const stopPlayback = useCallback(() => {
    playingRef.current = false;
    setIsPlaying(false);
    videoRef.current?.pause();
  }, []);

  const seekToClip = useCallback(
    (index: number) => {
      const v = videoRef.current;
      const list = clipsRef.current;
      if (!v || index < 0 || index >= list.length) return;

      const clip = list[index];
      clipIndexRef.current = index;
      setCurrentClipIndex(index);

      const applySeek = () => {
        v.currentTime = clip.startTime;
        if (playingRef.current) {
          void v.play().catch(() => {});
        }
      };

      if (!srcMatchesVideo(v, clip.src)) {
        v.src = clip.src;
        const onMeta = () => {
          v.removeEventListener("loadedmetadata", onMeta);
          applySeek();
        };
        v.addEventListener("loadedmetadata", onMeta);
      } else {
        applySeek();
      }
    },
    [],
  );

  const handlePlay = useCallback(() => {
    if (clipsRef.current.length === 0) return;

    if (playingRef.current) {
      stopPlayback();
      return;
    }

    playingRef.current = true;
    setIsPlaying(true);
    clipIndexRef.current = 0;
    setCurrentClipIndex(0);
    setPlaybackProgress(0);
    seekToClip(0);
    void videoRef.current?.play().catch(() => {});
  }, [seekToClip, stopPlayback]);

  const onTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v || !playingRef.current) return;

    const idx = clipIndexRef.current;
    const list = clipsRef.current;
    const clip = list[idx];
    if (!clip) return;

    const len = clipLen(clip);
    if (len <= 0) return;

    if (v.currentTime >= clip.endTime - 0.04) {
      const next = idx + 1;
      if (next >= list.length) {
        playingRef.current = false;
        setIsPlaying(false);
        setPlaybackProgress(totalDuration);
        return;
      }
      seekToClip(next);
      return;
    }

    let before = 0;
    for (let i = 0; i < idx; i++) {
      before += clipLen(list[i]);
    }
    setPlaybackProgress(before + (v.currentTime - clip.startTime));
  }, [seekToClip, totalDuration]);

  const onEnded = useCallback(() => {
    const v = videoRef.current;
    if (!v || !playingRef.current) return;
    const idx = clipIndexRef.current;
    const list = clipsRef.current;
    const clip = list[idx];
    if (!clip) return;
    if (v.currentTime < clip.endTime - 0.1) return;

    const next = idx + 1;
    if (next >= list.length) {
      playingRef.current = false;
      setIsPlaying(false);
      setPlaybackProgress(totalDuration);
      return;
    }
    seekToClip(next);
  }, [seekToClip, totalDuration]);

  const handleAddToTimeline = useCallback(
    (source: (typeof MEDIA_SOURCES)[number]) => {
      if (playingRef.current) stopPlayback();
      setClips((prev) => [...prev, newClipFromSource(source)]);
    },
    [stopPlayback],
  );

  const handleUpdateClip = useCallback(
    (clipId: string, field: "startTime" | "endTime", value: number) => {
      if (playingRef.current) stopPlayback();
      setClips((prev) =>
        prev.map((c) => {
          if (c.id !== clipId) return c;
          const next = { ...c, [field]: value };
          if (next.endTime < next.startTime) {
            if (field === "startTime") next.endTime = next.startTime;
            else next.startTime = next.endTime;
          }
          return next;
        }),
      );
    },
    [stopPlayback],
  );

  const handleRemoveClip = useCallback(
    (clipId: string) => {
      if (playingRef.current) stopPlayback();
      setClips((prev) => prev.filter((c) => c.id !== clipId));
    },
    [stopPlayback],
  );

  const handleDropFromLibrary = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const id = e.dataTransfer.getData("application/x-montage-source");
      const source = MEDIA_SOURCES.find((s) => s.id === id);
      if (source) handleAddToTimeline(source);
    },
    [handleAddToTimeline],
  );

  const handleClipDragStart = useCallback((e: React.DragEvent, clipId: string) => {
    dragClipIdRef.current = clipId;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/x-montage-clip", clipId);
  }, []);

  const handleClipDropReorder = useCallback(
    (e: React.DragEvent, targetId: string) => {
      e.preventDefault();
      const fromId = dragClipIdRef.current || e.dataTransfer.getData("application/x-montage-clip");
      dragClipIdRef.current = null;
      if (!fromId || fromId === targetId) return;
      if (playingRef.current) stopPlayback();
      setClips((prev) => {
        const fromIdx = prev.findIndex((c) => c.id === fromId);
        const toIdx = prev.findIndex((c) => c.id === targetId);
        if (fromIdx < 0 || toIdx < 0) return prev;
        const next = [...prev];
        const [item] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, item);
        return next;
      });
    },
    [stopPlayback],
  );

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback]);

  const progressPct = totalDuration > 0 ? (playbackProgress / totalDuration) * 100 : 0;

  const colors = [
    "bg-blue-500",
    "bg-violet-500",
    "bg-emerald-500",
    "bg-amber-500",
    "bg-rose-500",
  ];

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 font-sans dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link
            href="/"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
          >
            ← 返回首页
          </Link>
          <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            题目二：视频剪辑台
          </h1>
          <span className="w-16" aria-hidden />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-4 p-4">
        <aside className="w-60 shrink-0 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">素材库</h2>
          <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">可拖到下方时间线然后松开鼠标即可，或点「添加」添加你的素材。</p>
          <ul className="space-y-3">
            {MEDIA_SOURCES.map((source) => (
              <li
                key={source.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/x-montage-source", source.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700"
              >
                <video
                  src={source.src}
                  muted
                  preload="metadata"
                  className="aspect-video w-full bg-black object-cover"
                />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{source.name}</span>
                  <button
                    type="button"
                    onClick={() => handleAddToTimeline(source)}
                    className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white transition hover:bg-blue-700"
                  >
                    添加
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex flex-1 flex-col items-center justify-center rounded-lg border border-zinc-200 bg-black dark:border-zinc-800">
          <video
            ref={videoRef}
            className="aspect-video w-full max-w-2xl"
            controls={false}
            playsInline
            preload="auto"
            onTimeUpdate={onTimeUpdate}
            onEnded={onEnded}
          />
          <p className="mt-4 text-sm text-zinc-500">
            {clips.length === 0
              ? "请从左侧素材库添加片段到时间线（支持拖拽）"
              : isPlaying
                ? `播放中：第 ${currentClipIndex + 1} / ${clips.length} 段`
                : "点击下方播放按钮按时间线顺序预览"}
          </p>
        </section>
      </div>

      <footer className="border-t border-zinc-200 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-7xl">
          <div className="mb-3 flex items-center gap-4">
            <button
              type="button"
              onClick={handlePlay}
              disabled={clips.length === 0}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPlaying ? "⏸ 暂停" : "▶ 播放"}
            </button>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              总时长：{totalDuration.toFixed(1)}s · 当前进度：{playbackProgress.toFixed(1)}s
            </span>
          </div>

          <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className="h-full rounded-full bg-blue-600 transition-[width] duration-100 ease-linear"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div
            className="mb-3 flex h-8 w-full overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "copy";
            }}
            onDrop={handleDropFromLibrary}
          >
            {clips.length === 0 ? (
              <div className="flex w-full items-center justify-center text-xs text-zinc-400">
                拖入素材或点击「添加」
              </div>
            ) : (
              clips.map((clip, i) => {
                const w = totalDuration > 0 ? (clipLen(clip) / totalDuration) * 100 : 0;
                return (
                  <div
                    key={clip.id}
                    title={`${clip.name} ${clipLen(clip).toFixed(1)}s`}
                    className={`${colors[i % colors.length]} flex min-w-0 shrink-0 items-center justify-center border-r border-white/20 text-[10px] font-medium text-white last:border-r-0`}
                    style={{ width: `${w}%` }}
                  >
                    <span className="truncate px-1">{clip.name}</span>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex min-h-[64px] flex-wrap items-stretch gap-2 rounded-lg border-2 border-dashed border-zinc-300 p-3 dark:border-zinc-600">
            {clips.length === 0 ? (
              <p className="w-full text-center text-sm text-zinc-400">时间线为空 — 从左侧添加或拖入素材</p>
            ) : (
              clips.map((clip, i) => (
                <div
                  key={clip.id}
                  draggable
                  onDragStart={(e) => handleClipDragStart(e, clip.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                  }}
                  onDrop={(e) => handleClipDropReorder(e, clip.id)}
                  className={`flex min-w-[200px] flex-1 flex-col gap-2 rounded-md border border-zinc-300 bg-zinc-100 p-3 dark:border-zinc-600 dark:bg-zinc-800 ${
                    isPlaying && i === currentClipIndex ? "ring-2 ring-blue-500" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{clip.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveClip(clip.id)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                      起
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={clip.startTime}
                        onChange={(e) =>
                          handleUpdateClip(clip.id, "startTime", Number.parseFloat(e.target.value) || 0)
                        }
                        className="w-20 rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                      止
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={clip.endTime}
                        onChange={(e) =>
                          handleUpdateClip(clip.id, "endTime", Number.parseFloat(e.target.value) || 0)
                        }
                        className="w-20 rounded border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-600 dark:bg-zinc-900"
                      />
                    </label>
                    <span className="text-zinc-500">时长 {clipLen(clip).toFixed(1)}s</span>
                  </div>
                  <p className="text-[10px] text-zinc-400">拖拽卡片可调整顺序</p>
                </div>
              ))
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
