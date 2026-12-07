"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { CloseIcon, ImageIcon, SparkIcon } from "@/components/icons";
import { useToast } from "@/components/toast";
import { TOPICS, type FeedPost, type PublicUser } from "@/lib/types";

const MAX_LENGTH = 320;

const IMAGE_PRESETS = [
  {
    url: "https://images.pexels.com/photos/40895254/pexels-photo-40895254.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    alt: "Hands shaping a pot on a spinning wheel",
    label: "Studio",
  },
  {
    url: "https://images.pexels.com/photos/29347337/pexels-photo-29347337.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    alt: "Sunlight filtering through a misty forest trail",
    label: "Outside",
  },
  {
    url: "https://images.pexels.com/photos/39795727/pexels-photo-39795727.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    alt: "A cozy bookstore window full of books",
    label: "Reading",
  },
  {
    url: "https://images.pexels.com/photos/5084088/pexels-photo-5084088.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
    alt: "Fresh vegetables arranged on a wooden table",
    label: "Kitchen",
  },
];

type ComposerProps = {
  viewer: PublicUser;
  onCreated: (post: FeedPost) => void;
};

export function Composer({ viewer, onCreated }: ComposerProps) {
  const [value, setValue] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [image, setImage] = useState<{ url: string; alt: string } | null>(null);
  const [showImages, setShowImages] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pending, setPending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const toast = useToast();

  const remaining = MAX_LENGTH - value.length;
  const expanded = focused || value.length > 0 || Boolean(image) || showImages;
  const firstName = viewer.name.split(" ")[0];

  useEffect(() => {
    function onHashChange() {
      if (window.location.hash === "#compose") {
        document.getElementById("compose")?.scrollIntoView({ behavior: "smooth", block: "center" });
        textareaRef.current?.focus();
      }
    }
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function autosize(element: HTMLTextAreaElement) {
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 220)}px`;
  }

  async function publish() {
    const body = value.trim();
    if (!body || pending) return;
    setPending(true);
    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body,
          topic,
          imageUrl: image?.url ?? null,
          imageAlt: image?.alt ?? null,
        }),
      });
      const data = (await response.json()) as { post?: FeedPost; error?: string };
      if (!response.ok || !data.post) {
        toast(data.error ?? "Could not publish that post.", "error");
        return;
      }
      onCreated(data.post);
      setValue("");
      setTopic(null);
      setImage(null);
      setShowImages(false);
      setFocused(false);
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      toast("Posted. It's live in the demo database.", "success");
    } catch {
      toast("Network hiccup — your draft is still here.", "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <section id="compose" className="scroll-mt-24 border-b border-line/80 bg-card/50">
      <div className="flex gap-3 px-4 py-4 sm:px-5">
        <Avatar user={viewer} size={42} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(event) => {
              if (event.target.value.length > MAX_LENGTH) return;
              setValue(event.target.value);
              autosize(event.target);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                void publish();
              }
            }}
            rows={expanded ? 3 : 2}
            placeholder={`What's on your mind, ${firstName}?`}
            aria-label="Write a post"
            className="w-full resize-none bg-transparent text-[15.5px] leading-relaxed text-ink placeholder:text-muted focus:outline-none"
          />

          {image && (
            <div className="relative mt-2 overflow-hidden rounded-2xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt={image.alt} className="h-44 w-full object-cover" />
              <button
                type="button"
                onClick={() => setImage(null)}
                aria-label="Remove image"
                className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-shell backdrop-blur transition hover:bg-ink"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          )}

          {showImages && (
            <div className="mt-3 rounded-2xl border border-line bg-paper/60 p-2.5">
              <div className="flex items-center justify-between px-1 pb-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                  Pick a demo image
                </p>
                <button
                  type="button"
                  onClick={() => setShowImages(false)}
                  className="text-[11.5px] font-medium text-muted hover:text-ink"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setImage({ url: preset.url, alt: preset.alt });
                      setShowImages(false);
                    }}
                    className={`group relative overflow-hidden rounded-xl border transition ${
                      image?.url === preset.url ? "border-moss" : "border-line hover:border-line-strong"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.url}
                      alt={preset.alt}
                      className="h-16 w-full object-cover transition group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-ink/55 py-0.5 text-[9.5px] font-semibold text-shell backdrop-blur-sm">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {expanded && (
            <div className="thin-scroll mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setTopic(null)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  topic === null
                    ? "border-moss/30 bg-moss-soft text-moss"
                    : "border-line text-muted hover:border-line-strong hover:text-ink"
                }`}
              >
                no topic
              </button>
              {TOPICS.map((candidate) => (
                <button
                  key={candidate}
                  type="button"
                  onClick={() => setTopic(candidate === topic ? null : candidate)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    topic === candidate
                      ? "border-moss/30 bg-moss-soft text-moss"
                      : "border-line text-muted hover:border-line-strong hover:text-ink"
                  }`}
                >
                  #{candidate}
                </button>
              ))}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line/60 pt-2.5">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setShowImages((value) => !value)}
                aria-label="Add an image"
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium transition ${
                  showImages || image
                    ? "bg-moss-soft text-moss"
                    : "text-ink-soft hover:bg-moss-soft/60 hover:text-moss"
                }`}
              >
                <ImageIcon size={17} />
                <span className="hidden sm:inline">Image</span>
              </button>
              <span className="ml-1 hidden items-center gap-1 text-[11px] text-muted sm:inline-flex">
                <SparkIcon size={12} className="text-clay" />
                {topic ? `#${topic}` : "keep it small"}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {value.length > 0 && (
                <span
                  className={`text-[11.5px] font-medium tabular-nums ${
                    remaining < 20 ? "text-clay" : "text-muted"
                  }`}
                >
                  {remaining}
                </span>
              )}
              <button
                type="button"
                onClick={() => void publish()}
                disabled={!value.trim() || pending}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[12.5px] font-semibold text-shell transition hover:bg-moss active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-card"
              >
                {pending && (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-shell/40 border-t-shell" />
                )}
                Post
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
