import { useEffect, useId, useRef, useState } from "react";
import PersonAvatar from "./PersonAvatar";

function AvatarChoiceIcon({ gender }) {
  const female = gender === "Female";
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className="h-8 w-8">
      <circle cx="20" cy="15" r="8" fill="#F2C6A8" />
      {female ? (
        <path d="M11.5 16c0-8 3.4-12 8.5-12s8.5 4 8.5 12v8.5l-4-2.5-4.5 2-4.5-2-4 2.5V16Z" fill="#334155" />
      ) : (
        <path d="M12.5 15.5c.2-6.4 3-9.5 7.5-9.5 3.7 0 6.5 2.1 7.2 6.3-2.2-.7-4.2-1.8-5.8-3.4-1.5 2-4.3 3.4-8.9 3.8v2.8Z" fill="#1E293B" />
      )}
      <path d="M7 37c.8-7.6 5-12 13-12s12.2 4.4 13 12" fill={female ? "#A78BFA" : "#38BDF8"} />
      <path d="M7 37c.8-7.6 5-12 13-12s12.2 4.4 13 12" stroke="#082B59" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="17" cy="15" r=".8" fill="#334155" />
      <circle cx="23" cy="15" r=".8" fill="#334155" />
    </svg>
  );
}

function PlusIcon() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-7 w-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
}

function ChevronIcon({ open }) {
  return <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 7.5 5 5 5-5" /></svg>;
}

function normalizeChoice(value) {
  const normalized = String(value || "").trim().toLowerCase();
  return normalized === "male" ? "Male" : normalized === "female" ? "Female" : "";
}

export default function ProfilePhotoPicker({ name = "Profile", gender = "", photo = "", avatarStyle = "", onAvatar, onGallery, error = "" }) {
  const [open, setOpen] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [galleryError, setGalleryError] = useState("");
  const [selectedOverride, setSelectedOverride] = useState(null);
  const pickerId = useId().replace(/:/g, "");
  const optionsId = `profile-photo-options-${pickerId}`;
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const galleryInputRef = useRef(null);
  const propsKey = `${photo}\u0000${avatarStyle}\u0000${gender}`;
  const overrideAvatar = selectedOverride?.propsKey === propsKey ? selectedOverride.value : "";
  const selectedAvatar = overrideAvatar || normalizeChoice(avatarStyle) || normalizeChoice(gender);
  const previewAvatarStyle = overrideAvatar || avatarStyle;
  const selectionLabel = processingPhoto
    ? "Processing gallery photo…"
    : photo
      ? "Custom gallery photo selected"
      : normalizeChoice(avatarStyle)
        ? `${normalizeChoice(avatarStyle)} avatar selected`
        : gender
          ? `${gender} avatar · default`
          : "Choose an avatar or gallery photo";

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function chooseAvatar(value) {
    setGalleryError("");
    setSelectedOverride({ propsKey, value });
    onAvatar?.(value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  async function chooseGallery(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || typeof onGallery !== "function") return;
    setGalleryError("");
    setProcessingPhoto(true);
    try {
      await onGallery(file);
      setSelectedOverride(null);
    } catch {
      setGalleryError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    } finally {
      setProcessingPhoto(false);
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="profile-photo-picker min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <PersonAvatar key={photo ? `gallery-photo-${photo.slice(-24)}` : `avatar-${selectedAvatar || "default"}`} photo={photo} gender={gender} avatarStyle={previewAvatarStyle} name={name} className="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[11px] font-bold text-slate-500">Profile picture</p>
          <button ref={triggerRef} type="button" aria-haspopup="true" aria-expanded={open} aria-controls={optionsId} onClick={() => setOpen((current) => !current)} className="profile-photo-picker-trigger flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 text-left text-xs font-bold text-[#082B59] transition hover:border-cyan-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500">
            <span className="truncate" aria-live="polite">{selectionLabel}</span><ChevronIcon open={open} />
          </button>
        </div>
      </div>
      {open && <div id={optionsId} role="group" aria-label="Choose a profile picture" className="profile-photo-picker-menu mt-2 grid grid-cols-3 gap-2">
        {["Male", "Female"].map((choice) => {
          const selected = !photo && selectedAvatar === choice;
          return <button key={choice} type="button" aria-pressed={selected} onPointerDown={(event) => event.stopPropagation()} onClick={() => chooseAvatar(choice)} disabled={processingPhoto} className={`profile-photo-option flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-bold transition disabled:cursor-wait disabled:opacity-60 ${selected ? "border-cyan-500 bg-cyan-50 text-[#082B59] ring-2 ring-cyan-200" : "border-slate-200 bg-white text-[#082B59] hover:border-cyan-400 hover:bg-cyan-50"}`}>
            <AvatarChoiceIcon gender={choice} /><span>{choice} Avatar{selected ? " · Selected" : ""}</span>
          </button>;
        })}
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => galleryInputRef.current?.click()} disabled={processingPhoto} className="profile-photo-option profile-photo-gallery flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-cyan-400 bg-white px-2 py-2 text-[11px] font-bold text-[#082B59] transition hover:bg-cyan-50 disabled:cursor-wait disabled:opacity-60">
          <PlusIcon /><span>{processingPhoto ? "Processing…" : "Gallery"}</span>
        </button>
        <input ref={galleryInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { void chooseGallery(event); }} className="sr-only" aria-label="Choose profile photo from gallery" />
      </div>}
      <p className="mt-2 text-[11px] leading-4 text-slate-500">Choose Male or Female Avatar, or add a compressed photo from Gallery.</p>
      {(error || galleryError) && <p className="mt-1 text-xs font-semibold text-rose-700" role="alert">{error || galleryError}</p>}
    </div>
  );
}
