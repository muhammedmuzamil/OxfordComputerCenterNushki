import { useEffect, useRef, useState } from "react";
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

export default function ProfilePhotoPicker({ name = "Profile", gender = "", photo = "", avatarStyle = "", onAvatar, onGallery, error = "" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const galleryInputRef = useRef(null);
  const chosenAvatar = avatarStyle || gender;
  const selectionLabel = photo
    ? "Custom gallery photo selected"
    : avatarStyle
      ? `${avatarStyle} avatar selected`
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
    onAvatar?.(value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function chooseGallery(event) {
    if (event.target.files?.length) onGallery?.(event);
    event.target.value = "";
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="profile-photo-picker min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <PersonAvatar photo={photo} gender={gender} avatarStyle={avatarStyle} name={name} className="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[11px] font-bold text-slate-500">Profile picture</p>
          <button ref={triggerRef} type="button" aria-haspopup="true" aria-expanded={open} aria-controls="profile-photo-options" onClick={() => setOpen((current) => !current)} className="profile-photo-picker-trigger flex min-h-11 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 text-left text-xs font-bold text-[#082B59] transition hover:border-cyan-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500">
            <span className="truncate">{selectionLabel}</span><ChevronIcon open={open} />
          </button>
        </div>
      </div>
      {open && <div id="profile-photo-options" role="group" aria-label="Choose a profile picture" className="profile-photo-picker-menu mt-2 grid grid-cols-3 gap-2">
        {["Male", "Female"].map((choice) => <button key={choice} type="button" aria-pressed={!photo && chosenAvatar === choice} onClick={() => chooseAvatar(choice)} className="profile-photo-option flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-[11px] font-bold text-[#082B59] transition hover:border-cyan-400 hover:bg-cyan-50">
          <AvatarChoiceIcon gender={choice} /><span>{choice} Avatar</span>
        </button>)}
        <button type="button" onClick={() => galleryInputRef.current?.click()} className="profile-photo-option profile-photo-gallery flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-cyan-400 bg-white px-2 py-2 text-[11px] font-bold text-[#082B59] transition hover:bg-cyan-50">
          <PlusIcon /><span>Gallery</span>
        </button>
        <input ref={galleryInputRef} type="file" accept="image/*" onChange={chooseGallery} className="sr-only" aria-label="Choose profile photo from gallery" />
      </div>}
      <p className="mt-2 text-[11px] leading-4 text-slate-500">Choose Male or Female Avatar, or add a compressed photo from Gallery.</p>
      {error && <p className="mt-1 text-xs font-semibold text-rose-700" role="alert">{error}</p>}
    </div>
  );
}
