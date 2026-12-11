import { useState } from "react";

export default function PersonAvatar({ photo, gender, avatarStyle, name = "Profile", className = "h-12 w-12" }) {
  const [failedPhoto, setFailedPhoto] = useState("");
  const failed = Boolean(photo) && failedPhoto === photo;
  const normalizedGender = String(avatarStyle || gender || "").trim().toLowerCase();
  const isFemale = normalizedGender === "female" || normalizedGender === "females";

  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full border border-[#F5B91B]/35 bg-[#082B59] text-white shadow-sm ${className}`}>
      {photo && !failed ? (
        <img src={photo} alt={`${name} profile`} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setFailedPhoto(photo)} />
      ) : (
        <svg viewBox="0 0 48 48" aria-label={isFemale ? "Female profile avatar" : "Male profile avatar"} role="img" className="h-[72%] w-[72%]" fill="none">
          <circle cx="24" cy="16" r="8" fill="#F5B91B" />
          {isFemale ? <path d="M15 17c0-7 4-11 9-11s9 4 9 11v3h-3l-2-7c-2 2-6 4-13 4v-1Z" fill="#F5B91B" /> : null}
          <path d="M9 43c1-9 6-14 15-14s14 5 15 14" fill="#EAF5FF" />
          <path d="M15 43v-7m18 7v-7" stroke="#16B8E8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}
