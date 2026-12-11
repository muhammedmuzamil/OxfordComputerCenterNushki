
import React, { useEffect, useMemo, useRef, useState } from "react";
import academyLogo from "../assets/oxford-crest-transparent.png";
import developerPortrait from "../assets/dev image .jpg";
import ReadinessCheck from "../components/ReadinessCheck";
import ProfilePhotoPicker from "../components/ProfilePhotoPicker";
import RoleAssistant from "../components/RoleAssistant";
import ThemeToggle from "../components/ThemeToggle";
import { compressProfileImage } from "../lib/media";
import { sessionMatchesGender } from "../lib/sessionAudience";
import { calculateReadiness, createReadinessQuestions } from "../lib/readiness";
import { validateAdmissionDetails } from "../lib/admissionValidation";
import { safeApplicationErrorMessage } from "../lib/safeErrors";

/* =========================================================
   OXFORD COMPUTER CENTER & OXFORD ACADEMY — NUSHKI
   Main public homepage
   ========================================================= */

/* ---------------- EDITABLE CONFIGURATION ---------------- */

const LOGIN_ROUTE = "/login";
const STANDARD_COURSE_FEE = 1000;
const CURRENT_YEAR = new Date().getFullYear();
const DEFAULT_SESSION_OVERVIEW = [
  { id: "boys-1", name: "1 Boys Session", days: "Monday to Friday", time: "09:00 AM - 11:00 AM" },
  { id: "females-1", name: "1 Females Session", days: "Monday to Friday", time: "12:00 PM - 02:00 PM" },
  { id: "females-2", name: "2 Females Session", days: "Monday to Friday", time: "04:30 PM - 06:30 PM" },
];

function courseKey(name) {
  const key = String(name || "").trim().replace(/\s+course$/i, "").toLowerCase();
  return key === "ms office & digital productivity" ? "ms office" : key;
}

function getCatalogCourse(name, courses) {
  const key = courseKey(name);
  return courses.find((course) => courseKey(course.name) === key) || null;
}

const ACADEMY = {
  name: "Oxford Computer Center",
  subtitle: "& Oxford Academy Nushki",
  established: "2015",
  motto: "رب زدني علماً",
  tagline: "Learn • Grow • Excel",
  // Replace with the academy's official contact details.
  phone: "",
  whatsapp: "",
  email: "",
  address: "Nushki, Balochistan, Pakistan",
};

const DEVELOPER = {
  name: "Muhammed Muzamil",
  specialty: "Web Developer and Software Engineer",
  email: "Muhammedmuzamil104@gmail.com",
  phone: "03196678064",
};

const LOGO = academyLogo;

/* Replace these image URLs with your actual campus photographs. */
const HERO_SLIDES = [
  {
    image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1200&q=68&auto=format&fit=crop",
    eyebrow: "BUILD YOUR DIGITAL FUTURE",
    title: "Where Technology Meets Education.",
    description:
      "Discover practical computer education, creative skills, and modern technology in a learning environment designed for your future.",
    accent: "Your Future Starts Here.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=1200&q=68&auto=format&fit=crop",
    eyebrow: "LEARN BY DOING",
    title: "Practical Skills. Real Opportunities.",
    description:
      "Develop your confidence through hands-on computer training, guided projects, and professional learning.",
    accent: "Turn Knowledge Into Skills.",
  },
  {
    image:
      "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200&q=68&auto=format&fit=crop",
    eyebrow: "CREATE • EXPLORE • EXCEL",
    title: "A Better Way to Learn Technology.",
    description:
      "Explore computer fundamentals, graphic designing, video editing, and web development.",
    accent: "Make Your Ideas Happen.",
  },
];

/* ---------------- COURSE DATA ---------------- */

const COURSES = [
  {
    id: 1,
    title: "Basic Computer Course",
    category: "Basic Computer",
    short: "Build a strong foundation in computer operation and digital productivity.",
    duration: "3 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner",
    color: "blue",
    modules: [
      "Foundational computer skills and lab orientation",
      "Computer Hardware & Software",
      "Windows Operating System",
      "Basic MS Word: documents and formatting",
      "MS Excel: worksheets, formulas and tables",
      "MS PowerPoint: clear, polished presentations",
      "InPage: Urdu and bilingual page layout",
      "Internet & Email",
      "Typing practice and practical assignments",
    ],
  },
  {
    id: 2,
    title: "Graphic Designing",
    category: "Designing",
    short: "Learn to create professional graphics, posters, social media designs, and branding.",
    duration: "3 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner to Intermediate",
    color: "purple",
    modules: [
      "Introduction to Graphic Design",
      "Design Principles",
      "Color Theory: RGB & CMYK",
      "Typography",
      "Adobe Photoshop",
      "Adobe Illustrator",
      "CorelDRAW: vector illustration and print layouts",
      "Social Media Design",
      "Logo & Poster Design",
      "Practical Portfolio Projects",
    ],
  },
  {
    id: 3,
    title: "Video Editing",
    category: "Video Editing",
    short: "Understand video editing, storytelling, transitions, and professional content creation.",
    duration: "3 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner to Intermediate",
    color: "pink",
    modules: [
      "Introduction to Video Editing",
      "Video Formats and Resolutions",
      "Premiere Pro and CapCut workspace workflows",
      "Timeline and editing basics",
      "Cutting and Trimming",
      "Transitions and Effects",
      "Audio cleanup, music and sound levels",
      "Color correction and visual consistency",
      "Export settings for web and social platforms",
    ],
  },
  {
    id: 4,
    title: "Web Development",
    category: "Web Development",
    short: "Learn how modern websites are designed, developed, and brought online.",
    duration: "6 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner to Advanced",
    color: "cyan",
    modules: [
      "Introduction to Web Development",
      "HTML Fundamentals",
      "CSS and Responsive Design",
      "JavaScript Fundamentals",
      "React Fundamentals",
      "Tailwind CSS",
      "Working with APIs",
      "Website Projects",
      "Introduction to Deployment",
    ],
  },
  {
    id: 5,
    title: "MS Office",
    category: "Basic Computer",
    short: "Build confident day-to-day office skills through guided document, spreadsheet, and presentation projects.",
    duration: "2 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner",
    color: "blue",
    modules: [
      "MS Word: documents, page setup and professional formatting",
      "MS Word: tables, lists, headers, footers and print preparation",
      "MS Excel: worksheets, formulas and common functions",
      "MS Excel: sorting, filtering, charts and practical data entry",
      "MS PowerPoint: layouts, themes and presentation structure",
      "MS PowerPoint: images, charts and speaker-ready slide design",
      "File organization, PDF export and sharing",
      "Hands-on office assignments and review",
    ],
  },
  {
    id: 6,
    title: "InPage, Urdu Typing & Publishing",
    category: "Basic Computer",
    short: "Practice Urdu keyboarding and create well-structured bilingual pages for print and digital use.",
    duration: "6 Weeks",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner",
    color: "cyan",
    modules: [
      "Keyboard familiarity and accurate typing posture",
      "English and Urdu typing practice",
      "InPage workspace, fonts and text flow",
      "Urdu paragraphs, headings and page composition",
      "Bilingual layouts and right-to-left formatting",
      "Borders, columns and print-ready page setup",
      "Proofreading, export and practical publishing tasks",
    ],
  },
  {
    id: 7,
    title: "Brand Identity & Social Media Design",
    category: "Designing",
    short: "Create a cohesive visual identity and platform-ready promotional designs through practical briefs.",
    duration: "2 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner to Intermediate",
    color: "purple",
    modules: [
      "Design principles, hierarchy and visual consistency",
      "Photoshop image preparation and compositing",
      "Illustrator and CorelDRAW vector artwork workflows",
      "Logo concepts, color palettes and typography systems",
      "Social post, story and banner layouts",
      "Print-ready posters and export formats",
      "Client brief, revisions and portfolio presentation",
    ],
  },
  {
    id: 8,
    title: "Short-Form Video & Content Editing",
    category: "Video Editing",
    short: "Edit concise videos with clean pacing, readable titles, balanced audio, and platform-ready exports.",
    duration: "2 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Beginner to Intermediate",
    color: "pink",
    modules: [
      "Shot selection and short-form story structure",
      "CapCut and desktop editor project workflows",
      "Vertical timelines, trimming and pacing",
      "Captions, titles and accessible text placement",
      "Transitions, effects and restrained motion",
      "Voice, music and audio level balancing",
      "Color consistency and social platform exports",
      "Edit and review a complete short video project",
    ],
  },
  {
    id: 9,
    title: "Modern Frontend Development with React",
    category: "Web Development",
    short: "Move from web fundamentals to reusable React interfaces and responsive, project-based frontend work.",
    duration: "3 Months",
    schedule: "Monday to Friday · 3 session options",
    seats: "Limited Seats",
    level: "Intermediate",
    color: "cyan",
    modules: [
      "Semantic HTML and accessible page structure",
      "Responsive CSS and layout systems",
      "JavaScript modules, arrays and async data",
      "React components, props and state",
      "Forms, events and reusable interface patterns",
      "Tailwind CSS utility workflows",
      "API fundamentals and loading/error states",
      "Build and present a responsive frontend project",
    ],
  },
];

const CATEGORIES = [
  "All",
  "Basic Computer",
  "Designing",
  "Video Editing",
  "Web Development",
];

function getCourseColumnCount() {
  if (typeof window === "undefined") return 1;
  if (typeof window.matchMedia === "function") {
    if (window.matchMedia("(min-width: 1280px)").matches) return 3;
    if (window.matchMedia("(min-width: 640px)").matches) return 2;
    return 1;
  }
  if (window.innerWidth >= 1280) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

/* ---------------- ICON COMPONENT ---------------- */

function Icon({ name, size = 20, className = "" }) {
  const paths = {
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    arrow: <><path d="M5 12h14M12 5l7 7-7 7" /></>,
    down: <><path d="m6 9 6 6 6-6" /></>,
    right: <><path d="m9 18 6-6-6-6" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 1.9L7.7 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.9-.6l3 .5a2 2 0 0 1 2.1 2.4Z" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    location: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    graduation: <><path d="m2 10 10-5 10 5-10 5-10-5Z" /><path d="M6 12v5c3 3 9 3 12 0v-5M22 10v6" /></>,
    globe: <><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6M23 11h-6" /></>,
    laptop: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M2 21h20M8 17l-1 4M16 17l1 4" /></>,
    calendar: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[name] || paths.check}
    </svg>
  );
}

/* ---------------- SCROLL REVEAL ---------------- */

function useReveal() {
  useEffect(() => {
    const revealObserver = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("ox-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );

    const observeReveals = (root) => {
      if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
      const elements = [];
      if (root.nodeType === Node.ELEMENT_NODE && root.matches(".ox-reveal")) elements.push(root);
      elements.push(...root.querySelectorAll(".ox-reveal:not(.ox-visible)"));
      elements.forEach((element) => {
        if (revealObserver) revealObserver.observe(element);
        else element.classList.add("ox-visible");
      });
    };

    observeReveals(document);

    // Category/search filters replace cards after mount. Observe those new nodes
    // too so the reveal style can never leave a course at opacity: 0.
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => observeReveals(node));
      });
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutationObserver.disconnect();
      revealObserver?.disconnect();
    };
  }, []);
}

/* ---------------- MODAL ---------------- */

function Modal({ open, onClose, title, children, wide = false, compact = false }) {
  useEffect(() => {
    if (!open) return;

    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#031326]/75 p-4 backdrop-blur-md"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`ox-modal relative max-h-[90vh] w-full ${
          wide ? "max-w-2xl" : "max-w-lg"
        } overflow-y-auto rounded-[28px] bg-white shadow-2xl`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className={`sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 backdrop-blur ${compact ? "px-4 py-3.5 sm:px-5" : "px-6 py-5"}`}>
          <h3 className={`font-extrabold text-[#082B59] ${compact ? "text-lg sm:text-xl" : "text-xl"}`}>{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className={`rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 ${compact ? "grid h-10 w-10 place-items-center" : ""}`}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className={compact ? "p-4 sm:p-5" : "p-6"}>{children}</div>
      </div>
    </div>
  );
}

/* ---------------- ENROLLMENT FORM ---------------- */

function EnrollmentForm({ selectedCourse = "", adminCourses = [], onClose }) {
  const [form, setForm] = useState({
    studentName: "",
    guardianName: "",
    dob: "",
    qualification: "",
    email: "",
    phone: "",
    course: selectedCourse,
    gender: "",
    batch: "",
    notes: "",
    photoDataUrl: "",
    avatarStyle: "",
  });
  const [readinessAnswers, setReadinessAnswers] = useState({});
  const [readinessQuestions, setReadinessQuestions] = useState(() => createReadinessQuestions(selectedCourse));
  const [photoError, setPhotoError] = useState("");
  const [validationIssues, setValidationIssues] = useState([]);
  const [availableSessions, setAvailableSessions] = useState([]);
  const [loadedCourses, setLoadedCourses] = useState([]);

  const [submittedRequest, setSubmittedRequest] = useState(null);
  const [submissionError, setSubmissionError] = useState("");
  const [persistenceWarning, setPersistenceWarning] = useState(false);
  const [backendNotice, setBackendNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const knownCourseKeys = new Set(COURSES.map((course) => courseKey(course.title)));
  const admissionCourseOptions = [
    ...COURSES,
    ...loadedCourses.filter((course) => !knownCourseKeys.has(courseKey(course.name))).map((course) => ({
      id: course.id,
      title: course.name,
    })),
  ];
  const selectedCatalogCourse = getCatalogCourse(form.course, adminCourses.length ? adminCourses : loadedCourses);
  const selectedCourseFee = Number(selectedCatalogCourse?.fee ?? STANDARD_COURSE_FEE);
  const filteredSessions = availableSessions.filter((session) => sessionMatchesGender(session, form.gender));
  const readiness = calculateReadiness(readinessAnswers, form.course, readinessQuestions);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    import("../lib/admissionsStore").then(({ loadAdminData, ensureAdminDataReady, subscribeAdminData }) => {
      if (!active) return;
      const applySessions = () => {
        if (!active) return;
        const data = loadAdminData();
        const nextSessions = data.sessions || [];
        setLoadedCourses(data.courses || []);
        setAvailableSessions(nextSessions);
        setForm((current) => ({
          ...current,
          batch: nextSessions.some((session) => session.id === current.batch && sessionMatchesGender(session, current.gender))
            ? current.batch
            : current.gender
              ? nextSessions.find((session) => sessionMatchesGender(session, current.gender))?.id || ""
              : "",
        }));
      };
      applySessions();
      unsubscribe = subscribeAdminData(applySessions);
      void ensureAdminDataReady().then(applySessions).catch(() => {});
    }).catch(() => {
      if (active) setSubmissionError("Session options could not be loaded. Please refresh and try again.");
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  const update = (e) => {
    const { name, value } = e.target;
    setForm((old) => ({ ...old, [name]: value }));
    if (name === "course") {
      setReadinessAnswers({});
      setReadinessQuestions(createReadinessQuestions(value, readinessQuestions));
    }
    setValidationIssues([]);
  };

  const updateGender = (event) => {
    const gender = event.target.value;
    const matchingSession = availableSessions.find((session) => sessionMatchesGender(session, gender));
    setForm((current) => ({ ...current, gender, batch: matchingSession?.id || "" }));
    setValidationIssues([]);
  };

  const chooseAvatar = (avatarStyle) => setForm((current) => ({ ...current, avatarStyle, photoDataUrl: "" }));

  const updatePhoto = async (file) => {
    if (!file) return;
    setPhotoError("");
    try {
      const photoDataUrl = await compressProfileImage(file);
      setForm((current) => ({ ...current, photoDataUrl, avatarStyle: "" }));
    } catch {
      setPhotoError("Choose a JPG, PNG, or WebP image smaller than 12 MB.");
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmissionError("");
    setBackendNotice("");
    const selectedSession = filteredSessions.find((session) => session.id === form.batch);
    const issues = validateAdmissionDetails({
      name: form.studentName,
      father: form.guardianName,
      phone: form.phone,
      email: form.email,
      dob: form.dob,
      qualification: form.qualification,
      course: form.course,
      gender: form.gender,
      notes: form.notes,
      readinessAnswers,
    }, selectedSession);
    if (readiness.readinessPercent === null) issues.push("Answer all three course-readiness questions with at least 12 characters each.");
    setValidationIssues(issues);
    if (issues.length) return;
    setSubmitting(true);
    try {
      const { createAdmissionRequest } = await import("../lib/admissionsStore");
      const course = form.course.replace(/\s+Course$/i, "").trim();
      const result = createAdmissionRequest({
        name: form.studentName.trim(),
        father: form.guardianName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        dob: form.dob,
        qualification: form.qualification.trim(),
        gender: form.gender,
        photoDataUrl: form.photoDataUrl,
        avatarStyle: form.avatarStyle,
        course,
        courseTitle: form.course,
        fee: selectedCourseFee,
        sessionId: selectedSession?.id || form.batch,
        batch: form.batch,
        preferredBatch: selectedSession?.name || form.batch,
        notes: form.notes.trim(),
        ...readiness,
        readinessQuestions: readinessQuestions.map(({ id, prompt }) => ({ id, prompt })),
        readinessAnswers,
      });
      if (result.validationErrors) {
        setValidationIssues(result.validationErrors);
        return;
      }
      setSubmittedRequest(result.request);
      const sync = await result.syncPromise;
      setPersistenceWarning(!result.persisted && !sync.synced);
      setBackendNotice(sync.synced
        ? "Your request is saved on this device and synchronized with the academy."
        : sync.configured
          ? "Your request is saved on this device. Online sync is unavailable right now; the academy can review it from this browser."
          : "Your request is saved on this device and will remain available in this browser.");
    } catch (error) {
      setSubmissionError(safeApplicationErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRequest) {
    return (
      <div className="py-6 text-center" role="status" aria-live="polite">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <Icon name="check" size={32} />
        </div>
        <h3 className="text-2xl font-black text-[#082B59]">
          Admission Request Received
        </h3>
        <p className="mt-3 text-sm leading-7 text-slate-500">
          Your application is in the Oxford Academy admissions queue for review.
          Your student record and fee account will be created after approval.
        </p>
        <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-[#082B59]">
          Application reference: {submittedRequest.id}
        </p>
        {backendNotice && <p className="mt-3 text-xs leading-5 text-slate-500">{backendNotice}</p>}
        {persistenceWarning && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
            Your request is available for this browser session, but browser storage is unavailable. Please contact the academy before closing this page.
          </p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 rounded-xl bg-[#082B59] px-7 py-3 font-bold text-white transition hover:bg-[#10447c]"
        >
          Close
        </button>
      </div>
    );
  }

  const fieldClass =
    "mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none transition focus:border-[#16B8E8] focus:bg-white focus:ring-2 focus:ring-[#16B8E8]/15";

  return (
    <form noValidate onSubmit={submit} className="space-y-2.5">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">
          Student Name *
          <input
            required
            name="studentName"
            value={form.studentName}
            onChange={update}
            placeholder="Enter full name"
            maxLength={100}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Father / Guardian Name *
          <input
            required
            name="guardianName"
            value={form.guardianName}
            onChange={update}
            placeholder="Guardian's name"
            maxLength={100}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Date of Birth *
          <input
            required
            type="date"
            name="dob"
            value={form.dob}
            onChange={update}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Qualification *
          <input
            required
            name="qualification"
            value={form.qualification}
            onChange={update}
            placeholder="e.g. Matric, Intermediate"
            maxLength={120}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Phone Number *
          <input
            required
            type="tel"
            name="phone"
            value={form.phone}
            onChange={update}
            placeholder="03XXXXXXXXX"
            pattern="[0-9+\-\s]{10,16}"
            maxLength={18}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Email Address * (for portal matching)
          <input
            required
            type="email"
            name="email"
            value={form.email}
            onChange={update}
            placeholder="student@example.com"
            maxLength={254}
            className={fieldClass}
          />
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Gender *
          <select required name="gender" value={form.gender} onChange={updateGender} className={fieldClass}>
            <option value="">Choose gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </label>

        <label className="text-sm font-semibold text-slate-700">
          Select Course *
          <select
            required
            name="course"
            value={form.course}
            onChange={update}
            className={fieldClass}
          >
            <option value="">Choose a course</option>
            {admissionCourseOptions.map((course) => (
              <option key={course.id} value={course.title}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="text-sm font-semibold text-slate-700">
        <span className="mb-2 block">Profile photo (optional)</span>
        <ProfilePhotoPicker name={form.studentName || "Student"} gender={form.gender} avatarStyle={form.avatarStyle} photo={form.photoDataUrl} onAvatar={chooseAvatar} onGallery={updatePhoto} error={photoError} />
      </div>

      <label className="block text-sm font-semibold text-slate-700">
        Preferred Session *
        <select
          required
          name="batch"
          value={form.batch}
          onChange={update}
          className={fieldClass}
        >
          <option value="">Choose a session</option>
            {filteredSessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.name} · {session.time}
            </option>
          ))}
        </select>
      </label>

        <ReadinessCheck
          course={form.course}
          answers={readinessAnswers}
          questions={readinessQuestions}
          onChange={(question, value) => setReadinessAnswers((current) => ({ ...current, [question]: value }))}
          onRegenerate={() => { setReadinessQuestions(createReadinessQuestions(form.course, readinessQuestions)); setReadinessAnswers({}); }}
        />

      <div className="admission-helper-banner rounded-xl border border-cyan-200 bg-[#eff7ff] p-3 text-xs leading-5 text-slate-700">
        Please ensure that your information is correct. The academy will
        confirm admission and batch availability.
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F5B91B]/40 bg-amber-50 px-4 py-3 text-sm">
        <span className="font-semibold text-slate-700">Standard course fee</span>
        <strong className="shrink-0 text-[#082B59]">Rs. {selectedCourseFee.toLocaleString()} <span className="text-xs font-semibold text-slate-500">(PKR)</span></strong>
      </div>

      <label className="block text-sm font-semibold text-slate-700">
        Notes (optional)
        <textarea
          name="notes"
          value={form.notes}
          onChange={update}
          placeholder="Add any details the academy should know"
          rows={3}
          maxLength={2000}
          className={fieldClass}
        />
      </label>

      {validationIssues.length > 0 && <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900" role="alert" aria-live="assertive"><p>Please complete or correct these details before applying:</p><ul className="mt-2 list-disc space-y-1 pl-5">{validationIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}

      {submissionError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          {submissionError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#082B59] py-4 font-bold text-white shadow-lg shadow-blue-950/15 transition hover:-translate-y-0.5 hover:bg-[#10447c] disabled:cursor-wait disabled:opacity-70"
      >
        {submitting ? "Submitting request..." : "Submit Enrollment Details"}
        <Icon name="arrow" size={18} />
      </button>
    </form>
  );
}

/* ---------------- COURSE CARD ---------------- */

function CourseCard({ course, onEnroll, expanded, onToggleExpanded }) {
  return (
    <article data-course-id={course.id} className="home-course-card group flex min-w-0 flex-col rounded-[20px] border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#16B8E8]/50 hover:shadow-lg sm:p-6">
      <div className="flex items-start gap-3">
        <CourseLogo course={course} />
        <div className="min-w-0 flex-1 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-[.15em] text-[#16B8E8]">{course.category}</span>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">{course.level}</span>
          </div>
          <h3 className="mt-1 break-words text-lg font-extrabold leading-snug text-[#082B59] sm:text-xl">{course.title}</h3>
        </div>
      </div>
      <p className="mt-4 min-h-[3.25rem] text-sm leading-6 text-slate-600">{course.short}</p>

      <div className="my-5 grid grid-cols-2 gap-3 border-y border-slate-100 py-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Icon name="clock" size={15} /> Duration
          </div>
          <p className="mt-1 text-sm font-bold text-slate-700">
            {course.duration}
          </p>
        </div>
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Icon name="calendar" size={15} /> Schedule
          </div>
          <p className="mt-1 text-sm font-bold text-slate-700">
            {course.schedule}
          </p>
        </div>
      </div>

      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs font-bold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {course.remainingSeats === null ? course.seats : course.available && course.remainingSeats > 0 ? `${course.remainingSeats} Seats Available` : "Admissions Closed"}
        </span>
        <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-black text-[#082B59]">
          Rs. {Number(course.courseFee ?? STANDARD_COURSE_FEE).toLocaleString()}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onToggleExpanded(course.id)}
        aria-expanded={expanded}
        aria-controls={`course-modules-${course.id}`}
        className="mt-auto flex w-full items-center justify-between border-b border-slate-100 pb-4 text-sm font-bold text-[#082B59] transition hover:text-[#16B8E8]"
      >
        Course Modules
        <Icon
          name="down"
          size={18}
          className={`transition-transform duration-300 ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        id={`course-modules-${course.id}`}
        aria-hidden={!expanded}
        className={`grid transition-all duration-300 ${
          expanded
            ? "mt-4 grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className="space-y-3">
            {course.modules.map((module, index) => (
              <li
                key={module}
                className="flex items-start gap-3 text-xs leading-5 text-slate-600"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#eaf8fc] text-[10px] font-bold text-[#078cb8]">
                  {index + 1}
                </span>
                {module}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onEnroll(course.title)}
        className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#082B59] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#16B8E8] hover:text-[#082B59]"
      >
        Enroll in Course <Icon name="arrow" size={16} />
      </button>
    </article>
  );
}

function CourseLogo({ course }) {
  const title = String(course.title || "").toLowerCase();
  const kind = title.includes("office") || title.includes("inpage") || title.includes("typing")
    ? "office"
    : title.includes("design") || title.includes("brand") || title.includes("graphic")
      ? "design"
      : title.includes("video") || title.includes("editing")
        ? "video"
        : title.includes("web") || title.includes("frontend") || title.includes("react")
          ? "web"
          : title.includes("computer")
            ? "computer"
            : "academy";
  const palette = {
    office: "bg-blue-50 text-blue-700 ring-blue-100",
    design: "bg-violet-50 text-violet-700 ring-violet-100",
    video: "bg-rose-50 text-rose-700 ring-rose-100",
    web: "bg-cyan-50 text-cyan-800 ring-cyan-100",
    computer: "bg-amber-50 text-amber-800 ring-amber-100",
    academy: "bg-slate-100 text-[#082B59] ring-slate-200",
  };
  return (
    <span role="img" aria-label={`${course.title} course icon`} className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${palette[kind]}`}>
      <svg aria-hidden="true" viewBox="0 0 48 48" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {kind === "office" && <><rect x="9" y="7" width="30" height="34" rx="5" /><path d="M17 17h14M17 23h14M17 29h6M28 29h3M17 35h14" /><path d="M12 12h2" /></>}
        {kind === "design" && <><path d="m10 34 3-8L31 8l9 9-18 18-8 3-4-4Z" /><path d="m27 12 9 9M13 26l9 9M10 39h28" /></>}
        {kind === "video" && <><path d="M7 15h34v25H7zM7 10h34v8H7z" /><path d="m20 23 11 6-11 6V23Z" /><path d="m14 10 5 8m5-8 5 8m5-8 5 8" /></>}
        {kind === "web" && <><path d="m17 14-10 10 10 10M31 14l10 10-10 10M27 10l-6 28" /></>}
        {kind === "computer" && <><rect x="5" y="8" width="38" height="26" rx="4" /><path d="M18 41h12M24 34v7M11 15h26" /><circle cx="24" cy="25" r="4" /></>}
        {kind === "academy" && <><path d="m24 5 17 9-17 9-17-9 17-9Z" /><path d="M13 20v12c6 7 16 7 22 0V20M41 15v14" /><circle cx="41" cy="32" r="2" /></>}
      </svg>
    </span>
  );
}

function AcademyCrest({ className = "" }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`grid shrink-0 place-items-center overflow-visible ${className}`}>
      {failed
        ? <span className="grid h-full w-full place-items-center rounded-lg bg-[#F5B91B] text-xs font-black text-[#082B59]">OA</span>
        : <img src={LOGO} alt="Oxford Academy crest" className="h-full w-full object-contain drop-shadow-md" onError={() => setFailed(true)} />}
    </span>
  );
}

/* =========================================================
   MAIN HOME COMPONENT
   ========================================================= */

export default function Home() {
  useReveal();

  const [activeSlide, setActiveSlide] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [expandedCourseIds, setExpandedCourseIds] = useState(() => new Set());
  const [courseColumnCount, setCourseColumnCount] = useState(getCourseColumnCount);
  const [hideApplyShortcut, setHideApplyShortcut] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [adminCourses, setAdminCourses] = useState([]);
  const [adminSessions, setAdminSessions] = useState([]);
  const [developerOpen, setDeveloperOpen] = useState(false);
  const [developerPortraitFailed, setDeveloperPortraitFailed] = useState(false);
  const [slidePaused, setSlidePaused] = useState(false);

  const [headerScrolled, setHeaderScrolled] = useState(false);

  const coursesRef = useRef(null);
  const footerRef = useRef(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    let requested = false;
    const loadCatalog = () => {
      if (requested || !active) return;
      requested = true;
      import("../lib/admissionsStore").then(({ loadAdminData, ensureAdminDataReady, subscribeAdminData }) => {
        if (!active) return;
        const applyCourses = (data = loadAdminData()) => {
          if (active) {
            setAdminCourses(Array.isArray(data.courses) ? data.courses : []);
            setAdminSessions(Array.isArray(data.sessions) ? data.sessions : []);
          }
        };
        applyCourses();
        unsubscribe = subscribeAdminData(applyCourses);
        void ensureAdminDataReady().then(applyCourses).catch(() => {});
      }).catch(() => { requested = false; });
    };
    const section = coursesRef.current;
    if (!section) return undefined;
    let observer;
    let onScroll;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          loadCatalog();
          observer?.unobserve(section);
        }
      }, { rootMargin: "240px 0px", threshold: 0 });
      observer.observe(section);
    } else {
      onScroll = () => {
        if (section.getBoundingClientRect().top <= window.innerHeight + 240) {
          loadCatalog();
          window.removeEventListener("scroll", onScroll);
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }
    return () => {
      active = false;
      observer?.disconnect();
      if (onScroll) window.removeEventListener("scroll", onScroll);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => setHeaderScrolled(window.scrollY > 25);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const updateColumnCount = () => {
      const nextCount = getCourseColumnCount();
      setCourseColumnCount((currentCount) => currentCount === nextCount ? currentCount : nextCount);
    };
    window.addEventListener("resize", updateColumnCount, { passive: true });
    return () => window.removeEventListener("resize", updateColumnCount);
  }, []);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      const updateShortcutVisibility = () => {
        setHideApplyShortcut(footer.getBoundingClientRect().top <= window.innerHeight + 140);
      };
      window.addEventListener("scroll", updateShortcutVisibility, { passive: true });
      window.addEventListener("resize", updateShortcutVisibility);
      updateShortcutVisibility();
      return () => {
        window.removeEventListener("scroll", updateShortcutVisibility);
        window.removeEventListener("resize", updateShortcutVisibility);
      };
    }

    const footerObserver = new IntersectionObserver(
      ([entry]) => setHideApplyShortcut(entry.isIntersecting),
      { rootMargin: "0px 0px 140px 0px", threshold: 0 }
    );
    footerObserver.observe(footer);
    return () => footerObserver.disconnect();
  }, []);

  useEffect(() => {
    if (slidePaused) return;

    const timer = setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, 6500);

    return () => clearInterval(timer);
  }, [slidePaused]);

  const catalogCourses = useMemo(() => COURSES.map((course) => {
    const catalogCourse = getCatalogCourse(course.title, adminCourses);
    return {
      ...course,
      courseFee: Number(catalogCourse?.fee ?? STANDARD_COURSE_FEE),
      remainingSeats: catalogCourse ? Math.max(0, Number(catalogCourse.seats || 0) - Number(catalogCourse.enrolled || 0)) : null,
      available: catalogCourse?.available !== false,
    };
  }), [adminCourses]);
  const knownCourseKeys = useMemo(() => new Set(COURSES.map((course) => courseKey(course.title))), []);
  const customCatalogCourses = useMemo(() => {
    const seenCourseKeys = new Set();
    return adminCourses
      .filter((course) => {
        const key = courseKey(course.name);
        if (!key || knownCourseKeys.has(key) || seenCourseKeys.has(key)) return false;
        seenCourseKeys.add(key);
        return true;
      })
      .map((course) => ({
      id: course.id,
      title: course.name,
      category: "Other",
      short: "A practical program offered by Oxford Computer Center & Oxford Academy Nushki.",
      duration: course.duration || "To be announced",
      schedule: "Monday to Friday · Choose an available session",
      seats: "Limited Seats",
      level: "Academy Program",
      icon: "OX",
      color: "cyan",
      modules: ["Course outline provided by the academy", "Guided practice at Oxford Computer Lab"],
      courseFee: Number(course.fee ?? STANDARD_COURSE_FEE),
      remainingSeats: Math.max(0, Number(course.seats || 0) - Number(course.enrolled || 0)),
      available: course.available !== false,
      }));
  }, [adminCourses, knownCourseKeys]);
  const allCatalogCourses = useMemo(() => [...catalogCourses, ...customCatalogCourses], [catalogCourses, customCatalogCourses]);
  const courseCategories = useMemo(() => customCatalogCourses.length ? [...CATEGORIES, "Other"] : CATEGORIES, [customCatalogCourses.length]);
  const activeCategory = courseCategories.includes(category) ? category : "All";
  const filteredCourses = useMemo(() => {
    return allCatalogCourses.filter((course) => {
      const matchesCategory =
        activeCategory === "All" || course.category === activeCategory;

      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        course.title.toLowerCase().includes(query) ||
        course.short.toLowerCase().includes(query) ||
        course.category.toLowerCase().includes(query) ||
        course.modules.some((module) =>
          module.toLowerCase().includes(query)
        );

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, allCatalogCourses, search]);

  const visibleCourseColumnCount = Math.min(courseColumnCount, Math.max(filteredCourses.length, 1));
  const courseColumns = useMemo(() => {
    const columns = Array.from({ length: visibleCourseColumnCount }, () => []);
    filteredCourses.forEach((course, index) => {
      columns[index % visibleCourseColumnCount].push(course);
    });
    return columns;
  }, [filteredCourses, visibleCourseColumnCount]);

  const selectCategory = (nextCategory) => {
    setExpandedCourseIds(new Set());
    setCategory(courseCategories.includes(nextCategory) ? nextCategory : "All");
  };

  const updateCourseSearch = (nextSearch) => {
    setExpandedCourseIds(new Set());
    setSearch(nextSearch);
  };

  const openEnrollment = (course = "") => {
    setSelectedCourse(course);
    setEnrollOpen(true);
    import("../lib/admissionsStore").then(({ loadAdminData, ensureAdminDataReady }) => {
      const snapshot = loadAdminData();
      setAdminCourses(snapshot.courses || []);
      setAdminSessions(snapshot.sessions || []);
      void ensureAdminDataReady().then(() => {
        const ready = loadAdminData();
        setAdminCourses(ready.courses || []);
        setAdminSessions(ready.sessions || []);
      }).catch(() => {});
    }).catch(() => {});
  };

  const scrollToCourses = () => {
    coursesRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const nextSlide = () => {
    setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
  };

  const previousSlide = () => {
    setActiveSlide(
      (current) =>
        (current - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );
  };

  const whatsappLink = ACADEMY.whatsapp
    ? `https://wa.me/${ACADEMY.whatsapp.replace(/\D/g, "")}`
    : null;

  const slide = HERO_SLIDES[activeSlide];
  const sessionsById = new Map(adminSessions.map((session) => [session.id, session]));
  const sessionOverview = DEFAULT_SESSION_OVERVIEW.map((defaultSession) => {
    const savedSession = sessionsById.get(defaultSession.id);
    return savedSession
      ? { ...defaultSession, time: savedSession.time || defaultSession.time }
      : defaultSession;
  });

  return (
    <div className="oxford-site portal-shell min-h-screen overflow-hidden bg-[#f6f8fc] text-slate-800">
      <style>{`
        html { scroll-behavior: smooth; }
        .oxford-site {
          --ox-navy: #082B59;
          --ox-gold: #F5B91B;
          --ox-cyan: #16B8E8;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .ox-reveal {
          opacity: 0;
          transform: translateY(28px) scale(.99);
          transition:
            opacity .85s cubic-bezier(.22,1,.36,1),
            transform .85s cubic-bezier(.22,1,.36,1);
        }
        .ox-reveal.ox-visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
        .ox-modal { animation: oxModal .35s cubic-bezier(.16,1,.3,1); }
        @keyframes oxModal {
          from { opacity: 0; transform: translateY(22px) scale(.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes oxFloat {
          0%,100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }
        @keyframes oxPulse {
          0%,100% { box-shadow: 0 0 0 0 rgba(22,184,232,.25); }
          50% { box-shadow: 0 0 0 12px rgba(22,184,232,0); }
        }
        .ox-float { animation: oxFloat 6s ease-in-out infinite; }
        .ox-pulse { animation: oxPulse 2.5s infinite; }
        .ox-slide-image {
          animation: oxImage .9s cubic-bezier(.22,1,.36,1);
        }
        @keyframes oxImage {
          from { opacity: .3; transform: scale(1.04); }
          to { opacity: 1; transform: scale(1); }
        }
        .ox-category {
          scrollbar-width: none;
        }
        .ox-category::-webkit-scrollbar { display:none; }
        .ox-nav-link { position:relative; }
        .ox-nav-link:after {
          content:"";
          position:absolute;
          bottom:-8px;
          left:0;
          width:0;
          height:2px;
          background:var(--ox-gold);
          transition:width .3s ease;
        }
        .ox-nav-link:hover:after { width:100%; }
        .ox-glass {
          background:rgba(255,255,255,.88);
          backdrop-filter:blur(22px);
          -webkit-backdrop-filter:blur(22px);
        }
        .ox-grid-pattern {
          background-image: radial-gradient(rgba(22,184,232,.17) 1px, transparent 1px);
          background-size:25px 25px;
        }
        .ox-gradient-text {
          background:linear-gradient(100deg,#ffffff 10%,#F5B91B 90%);
          -webkit-background-clip:text;
          background-clip:text;
          color:transparent;
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            scroll-behavior:auto !important;
            animation-duration:.01ms !important;
            transition-duration:.01ms !important;
          }
          .ox-reveal { opacity:1; transform:none; }
        }
      `}</style>

      {/* =====================================================
          1. HEADER
      ===================================================== */}

      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          headerScrolled
            ? "ox-glass border-b border-slate-200/80 py-2 shadow-lg shadow-[#082B59]/5"
            : "bg-[#061e3d]/95 py-3 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
          {/* Branding */}
          <a href="#home" className="flex min-w-0 items-center gap-3">
            <AcademyCrest className="h-14 w-14 sm:h-16 sm:w-16 lg:h-[72px] lg:w-[72px]" />
            <div className="min-w-0">
              <p
                className={`truncate text-sm font-black tracking-tight sm:text-base ${
                  headerScrolled ? "text-[#082B59]" : "text-white"
                }`}
              >
                OXFORD COMPUTER CENTER
              </p>
              <p
                className={`truncate text-[10px] font-semibold tracking-[.12em] sm:text-xs ${
                  headerScrolled ? "text-slate-500" : "text-cyan-100"
                }`}
              >
                OXFORD ACADEMY • NUSHKI
              </p>
            </div>
          </a>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-7 xl:flex">
            {[
              ["Home", "#home"],
              ["Labs", "#labs"],
              ["Courses", "#courses"],
              ["Admissions & Docs", "#admissions"],
              ["Contact", "#contact"],
            ].map(([label, href]) => (
              <a
                key={label}
                href={href}
                className={`ox-nav-link whitespace-nowrap text-xs font-bold transition ${
                  headerScrolled
                    ? "text-[#082B59] hover:text-[#16B8E8]"
                    : "text-white/85 hover:text-[#F5B91B]"
                }`}
              >
                {label}
              </a>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 lg:flex">
            <ThemeToggle compact lightHeader={headerScrolled} className="hidden xl:inline-flex" />
            <button
              onClick={scrollToCourses}
              aria-label="Search courses"
              className={`rounded-xl p-2.5 transition ${
                headerScrolled
                  ? "text-[#082B59] hover:bg-blue-50"
                  : "text-white hover:bg-white/10"
              }`}
            >
              <Icon name="search" size={19} />
            </button>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-xl bg-[#16a66a] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#128957]"
              >
                WhatsApp
              </a>
            )}

            <button
              onClick={() => (window.location.href = LOGIN_ROUTE)}
              className="whitespace-nowrap rounded-xl bg-[#F5B91B] px-5 py-3 text-xs font-black text-[#082B59] shadow-lg shadow-amber-500/15 transition hover:-translate-y-0.5 hover:bg-white"
            >
              Portal Login <span className="ml-1">↗</span>
            </button>
          </div>

          {/* Mobile menu button */}
          <ThemeToggle compact lightHeader={headerScrolled} className="xl:hidden" />
          <button
            onClick={() => setMobileMenu(true)}
            aria-label="Open navigation menu"
            className={`rounded-xl p-2.5 xl:hidden ${
              headerScrolled
                ? "text-[#082B59] hover:bg-slate-100"
                : "text-white hover:bg-white/10"
            }`}
          >
            <Icon name="menu" size={24} />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileMenu && (
        <div className="fixed inset-0 z-[80] xl:hidden">
          <div
            className="absolute inset-0 bg-[#031326]/65 backdrop-blur-sm"
            onClick={() => setMobileMenu(false)}
          />
          <aside className="absolute right-0 top-0 flex h-full w-[min(88%,360px)] flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-6">
              <div>
                <p className="font-black text-[#082B59]">OXFORD ACADEMY</p>
                <p className="text-xs text-slate-400">Nushki • Est. 2015</p>
              </div>
              <button
                onClick={() => setMobileMenu(false)}
                className="rounded-full bg-slate-100 p-2"
                aria-label="Close menu"
              >
                <Icon name="close" />
              </button>
            </div>

            <nav className="mt-8 flex flex-col gap-2">
              {[
                ["Home", "#home"],
                ["Labs", "#labs"],
                ["Courses", "#courses"],
                ["Admissions & Documents", "#admissions"],
                ["Contact", "#contact"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={() => setMobileMenu(false)}
                  className="rounded-xl px-4 py-4 text-sm font-bold text-[#082B59] transition hover:bg-blue-50"
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="mt-auto space-y-3 border-t border-slate-100 pt-6">
              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex justify-center rounded-xl bg-emerald-600 py-3.5 font-bold text-white"
                >
                  Contact on WhatsApp
                </a>
              )}
              <button
                onClick={() => (window.location.href = LOGIN_ROUTE)}
                className="w-full rounded-xl bg-[#082B59] py-4 font-bold text-white"
              >
                Portal Login ↗
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================
          2. HERO / COMPUTER LAB SLIDER
      ===================================================== */}

      <section id="home" className="relative min-h-[min(760px,90svh)] bg-[#061e3d] pt-20">
        <div className="absolute inset-0 overflow-hidden">
          {HERO_SLIDES.map((item, index) => (
            <div
              key={item.title}
              className={`absolute inset-0 transition-opacity duration-[1200ms] ${
                activeSlide === index ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                key={item.image}
                src={item.image}
                alt={`Oxford Academy learning environment ${index + 1}`}
                className={`h-full w-full object-cover ${
                  activeSlide === index ? "ox-slide-image" : ""
                }`}
                loading={activeSlide === index ? "eager" : "lazy"}
                fetchPriority={activeSlide === index ? "high" : "low"}
                decoding="async"
              />
            </div>
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-[#04172f]/95 via-[#082B59]/80 to-[#082B59]/30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061e3d] via-transparent to-[#061e3d]/30" />
          <div className="absolute inset-0 ox-grid-pattern opacity-30" />
        </div>

        <div className="relative mx-auto flex min-h-[650px] max-w-[1440px] items-center px-5 pb-20 pt-20 sm:px-10 lg:px-16">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 backdrop-blur-lg">
              <span className="h-2 w-2 rounded-full bg-[#F5B91B] shadow-[0_0_12px_#F5B91B]" />
              <span className="text-[10px] font-black uppercase tracking-[.2em] text-cyan-100 sm:text-xs">
                {slide.eyebrow}
              </span>
            </div>

            <div className="mb-5 flex flex-wrap items-center gap-3">
              <span className="text-2xl text-[#F5B91B] sm:text-3xl">
                {ACADEMY.motto}
              </span>
              <span className="h-px w-12 bg-white/40" />
              <span className="text-xs font-bold uppercase tracking-[.22em] text-white/70">
                Established {ACADEMY.established}
              </span>
            </div>

            <h1 className="max-w-4xl text-4xl font-black leading-[1.12] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-[76px]">
              {slide.title.split(" ").slice(0, -2).join(" ")}{" "}
              <span className="ox-gradient-text">
                {slide.title.split(" ").slice(-2).join(" ")}
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-sm leading-8 text-slate-200 sm:text-base sm:leading-9">
              {slide.description}
            </p>

            <p className="mt-4 text-sm font-bold tracking-wide text-[#F5B91B]">
              {slide.accent}
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <button
                onClick={() => openEnrollment("")}
                className="group flex min-h-12 items-center gap-3 rounded-xl bg-[#F5B91B] px-6 py-3.5 text-sm font-black text-[#082B59] shadow-lg shadow-amber-500/15 transition duration-300 hover:-translate-y-0.5 hover:bg-white"
              >
                Apply for Admission
                <Icon
                  name="arrow"
                  size={18}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>

              <a
                href="#courses"
                className="flex min-h-12 items-center gap-3 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:border-[#16B8E8] hover:bg-[#16B8E8]/20"
              >
                Explore Courses
                <Icon name="right" size={17} />
              </a>
              <a href={LOGIN_ROUTE} className="flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 py-3.5 text-sm font-bold text-white transition hover:border-white/50 hover:bg-white/10">Log in</a>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-6 border-t border-white/15 pt-7">
              <div>
                <p className="text-2xl font-black text-white">2015</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  Established
                </p>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <div>
                <p className="text-2xl font-black text-white">Practical</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  Skill-Based Learning
                </p>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <div>
                <p className="text-2xl font-black text-white">Nushki</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  Our Campus
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Slider controls */}
        <div
          className="absolute bottom-9 right-5 z-10 flex items-center gap-3 sm:right-12 lg:right-16"
          onMouseEnter={() => setSlidePaused(true)}
          onMouseLeave={() => setSlidePaused(false)}
        >
          <button
            onClick={previousSlide}
            aria-label="Previous slide"
            className="rounded-full border border-white/30 bg-white/10 p-3 text-white backdrop-blur-lg transition hover:bg-white hover:text-[#082B59]"
          >
            <span className="text-xl">←</span>
          </button>

          <div className="flex items-center gap-2">
            {HERO_SLIDES.map((item, index) => (
              <button
                key={item.title}
                onClick={() => setActiveSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
                className={`h-2 rounded-full transition-all duration-500 ${
                  activeSlide === index
                    ? "w-9 bg-[#F5B91B]"
                    : "w-2 bg-white/60 hover:bg-white"
                }`}
              />
            ))}
          </div>

          <button
            onClick={nextSlide}
            aria-label="Next slide"
            className="rounded-full border border-white/30 bg-white/10 p-3 text-white backdrop-blur-lg transition hover:bg-white hover:text-[#082B59]"
          >
            <span className="text-xl">→</span>
          </button>
        </div>
      </section>

      {/* =====================================================
          INTRODUCTION / HIGHLIGHT STRIP
      ===================================================== */}

      <section className="relative z-10 mx-auto mt-6 mb-8 max-w-[1440px] px-4 sm:mt-8 sm:mb-10 sm:px-8 lg:px-12">
        <div className="overflow-hidden rounded-[22px] border border-[#082B59]/10 bg-white shadow-lg shadow-[#082B59]/[.06]">
          <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-[.85fr_2fr] lg:items-center lg:gap-6 lg:p-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#082B59] text-[#F5B91B]"><Icon name="laptop" size={22} /></span>
              <div><p className="text-[10px] font-black uppercase tracking-[.18em] text-cyan-700">Campus schedule</p><h2 className="mt-1 text-base font-black text-[#082B59]">Oxford Computer Lab</h2><p className="mt-0.5 text-xs font-medium text-slate-500">Monday to Friday</p></div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {sessionOverview.slice(0, 3).map((session) => <div key={session.id} className="rounded-xl bg-slate-50 px-3 py-3"><p className="text-xs font-bold text-[#082B59]">{session.name}</p><p className="mt-1 text-[11px] font-medium text-slate-500">{session.time || "Timing set by administration"}</p></div>)}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          LABS / LEARNING ENVIRONMENT
      ===================================================== */}

      <section id="labs" className="relative py-24 sm:py-32">
        <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-cyan-100/40 blur-[100px]" />

        <div className="relative mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
          <div className="grid items-center gap-12 lg:grid-cols-[.9fr_1.1fr]">
            <div className="ox-reveal">
              <span className="text-xs font-black uppercase tracking-[.22em] text-[#16B8E8]">
                THE LEARNING EXPERIENCE
              </span>
              <h2 className="mt-5 text-3xl font-black leading-tight tracking-tight text-[#082B59] sm:text-4xl lg:text-5xl">
                Learn in an Environment Built for{" "}
                <span className="text-[#16B8E8]">Growth.</span>
              </h2>
              <p className="mt-6 text-sm leading-8 text-slate-500 sm:text-base">
                At Oxford Computer Center & Oxford Academy, learning goes
                beyond textbooks. Our focus is on understanding technology,
                developing practical skills, and preparing students to use
                computers confidently.
              </p>

              <div className="mt-8 space-y-5">
                {[
                  "Hands-on computer practice",
                  "Guided learning and practical assignments",
                  "Supportive learning environment",
                  "Focus on real-world digital skills",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-100 text-[#079bc8]">
                      <Icon name="check" size={16} />
                    </span>
                    <span className="text-sm font-semibold text-slate-700">
                      {item}
                    </span>
                  </div>
                ))}
              </div>

              <a
                href="#courses"
                className="mt-9 inline-flex items-center gap-3 rounded-xl bg-[#082B59] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#16B8E8] hover:text-[#082B59]"
              >
                Discover Our Courses
                <Icon name="arrow" size={17} />
              </a>
            </div>

            <div className="ox-reveal relative">
              <div className="absolute -right-5 -top-5 h-36 w-36 rounded-full border-[20px] border-[#F5B91B]/20" />
              <div className="relative grid grid-cols-2 gap-4">
                <div className="ox-float overflow-hidden rounded-[25px]">
                  <img
                    src="https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80"
                    alt="Computer workstation"
                    className="h-64 w-full object-cover sm:h-80"
                    loading="lazy"
                  />
                </div>
                <div className="mt-12 overflow-hidden rounded-[25px]">
                  <img
                    src="https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80"
                    alt="Students learning technology"
                    className="h-64 w-full object-cover sm:h-80"
                    loading="lazy"
                  />
                </div>
                <div className="philosophy-card absolute bottom-5 left-1/2 w-[85%] -translate-x-1/2 rounded-2xl border border-white/40 bg-white/90 p-5 shadow-2xl backdrop-blur-xl sm:bottom-10">
                  <p className="philosophy-kicker text-xs font-bold uppercase tracking-widest text-[#16B8E8]">
                    OUR PHILOSOPHY
                  </p>
                  <p className="philosophy-title mt-2 text-lg font-black text-[#082B59]">
                    Learn Today. Lead Tomorrow.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          3. COURSES
      ===================================================== */}

      <section
        id="courses"
        ref={coursesRef}
        className="relative bg-white py-24 sm:py-28"
      >
        <div className="absolute inset-0 ox-grid-pattern opacity-[.15]" />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
          <div className="ox-reveal mx-auto max-w-2xl text-center">
            <span className="text-xs font-black uppercase tracking-[.22em] text-[#16B8E8]">
              EXPLORE YOUR POSSIBILITIES
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-[#082B59] sm:text-5xl">
              Courses That Build Your <span className="text-[#16B8E8]">Future.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-slate-500 sm:text-base">
              Discover practical courses designed to help you develop
              confidence, creativity, and modern computer skills.
            </p>
          </div>

          {/* Search and category filters */}
          <div className="ox-reveal mt-12">
            <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-[0_10px_40px_rgba(8,43,89,.06)] focus-within:border-[#16B8E8] focus-within:ring-4 focus-within:ring-[#16B8E8]/10">
              <Icon name="search" size={21} className="ml-3 text-[#16B8E8]" />
              <input
                value={search}
                onChange={(e) => updateCourseSearch(e.target.value)}
                placeholder="Search courses, skills or modules..."
                className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-slate-400"
                aria-label="Search courses"
              />
              {search && (
                <button
                  onClick={() => updateCourseSearch("")}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="ox-category mt-7 flex gap-2 overflow-x-auto pb-3 md:flex-wrap md:justify-center" role="group" aria-label="Filter courses by category">
              {courseCategories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => selectCategory(item)}
                  aria-pressed={activeCategory === item}
                  className={`min-h-11 shrink-0 rounded-full px-5 py-3 text-xs font-bold transition duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B91B] ${
                    activeCategory === item
                      ? "bg-[#082B59] text-white shadow-lg shadow-[#082B59]/20"
                      : "border border-slate-200 bg-white text-slate-500 hover:border-[#16B8E8] hover:text-[#082B59]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Course grid */}
          <div
            className={`mx-auto mt-8 grid min-w-0 items-start gap-5 lg:gap-6 ${visibleCourseColumnCount === 1 ? "max-w-[680px]" : visibleCourseColumnCount === 2 ? "max-w-[1080px]" : ""}`}
            style={{ gridTemplateColumns: `repeat(${visibleCourseColumnCount}, minmax(0, 1fr))` }}
            aria-live="polite"
            aria-label={`${filteredCourses.length} matching courses`}
          >
            {courseColumns.map((column, columnIndex) => (
              <div className="flex min-w-0 flex-col gap-5 lg:gap-6" key={`course-column-${columnIndex}`}>
                {column.map((course) => (
                  <div className="ox-reveal min-w-0" key={course.id}>
                    <CourseCard
                      course={course}
                      onEnroll={openEnrollment}
                      expanded={expandedCourseIds.has(course.id)}
                      onToggleExpanded={(courseId) => setExpandedCourseIds((current) => {
                        const next = new Set(current);
                        if (next.has(courseId)) next.delete(courseId);
                        else next.add(courseId);
                        return next;
                      })}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>

          {filteredCourses.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 py-16 text-center">
              <Icon name="search" size={30} className="text-[#16B8E8]" />
              <h3 className="mt-4 font-black text-[#082B59]">
                No courses found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try another search term or select a different category.
              </p>
              <button
                onClick={() => {
                  updateCourseSearch("");
                  selectCategory("All");
                }}
                className="mt-5 font-bold text-[#16B8E8]"
              >
                Reset Filters
              </button>
            </div>
          )}

          <div className="ox-reveal mt-14 overflow-hidden rounded-[25px] bg-[#082B59] p-7 sm:p-10">
            <div className="relative flex flex-col items-start justify-between gap-7 sm:flex-row sm:items-center">
              <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
              <div className="relative">
                <p className="text-xs font-black uppercase tracking-[.2em] text-[#F5B91B]">
                  READY TO BEGIN?
                </p>
                <h3 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  Your Learning Journey Starts Here.
                </h3>
                <p className="mt-3 text-sm text-blue-100/70">
                  Choose a course and take your first step towards new skills.
                </p>
              </div>
              <button
                onClick={() => openEnrollment("")}
                className="relative flex shrink-0 items-center gap-3 rounded-xl bg-[#F5B91B] px-7 py-4 text-sm font-black text-[#082B59] transition hover:-translate-y-1 hover:bg-white"
              >
                Apply for Admission
                <Icon name="arrow" size={17} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          4. ADMISSIONS & DOCUMENTATION
      ===================================================== */}

      <section
        id="admissions"
        className="relative overflow-hidden bg-[#071f40] py-24 text-white sm:py-28"
      >
        <div className="absolute -left-48 top-0 h-96 w-96 rounded-full bg-[#16B8E8]/10 blur-[100px]" />
        <div className="absolute -right-48 bottom-0 h-96 w-96 rounded-full bg-[#F5B91B]/10 blur-[100px]" />

        <div className="relative mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
          <div className="ox-reveal max-w-2xl">
            <span className="text-xs font-black uppercase tracking-[.22em] text-[#F5B91B]">
              JOIN OXFORD ACADEMY
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
              Admission Made <span className="text-[#16B8E8]">Simple.</span>
            </h2>
            <p className="mt-5 text-sm leading-8 text-blue-100/65">
              Get ready to start your learning journey. Prepare the required
              documents and follow the admission process below.
            </p>
          </div>

          <div className="mt-14 grid gap-10 lg:grid-cols-2">
            {/* Documents */}
            <div className="ox-reveal rounded-[25px] border border-white/10 bg-white/[.055] p-7 backdrop-blur-xl sm:p-9">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5B91B]/15 text-[#F5B91B]">
                  <Icon name="graduation" size={25} />
                </div>
                <div>
                  <h3 className="text-xl font-black">Required Documents</h3>
                  <p className="mt-1 text-xs text-blue-100/55">
                    Keep these documents ready for admission.
                  </p>
                </div>
              </div>

              <div className="mt-8 space-y-5">
                {[
                  ["CNIC / B-Form", "A copy of the student's CNIC or B-Form."],
                  ["Passport Size Photographs", "Recent photographs for student records."],
                  ["Academic Certificates", "Previous academic certificates or DMCs."],
                  ["Admission Application", "Completed student admission information."],
                ].map(([title, description], index) => (
                  <div key={title} className="flex items-start gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#16B8E8]/15 text-sm font-black text-[#16B8E8]">
                      0{index + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold">{title}</h4>
                      <p className="mt-1 text-xs leading-6 text-blue-100/55">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 rounded-xl border border-[#F5B91B]/20 bg-[#F5B91B]/10 p-4">
                <p className="text-xs leading-6 text-amber-100">
                  Please confirm the exact document requirements with the
                  academy before submitting your application.
                </p>
              </div>
            </div>

            {/* Admission process */}
            <div className="ox-reveal rounded-[25px] border border-white/10 bg-white/[.055] p-7 backdrop-blur-xl sm:p-9">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#16B8E8]/15 text-[#16B8E8]">
                  <Icon name="calendar" size={25} />
                </div>
                <div>
                  <h3 className="text-xl font-black">Admission Process</h3>
                  <p className="mt-1 text-xs text-blue-100/55">
                    Understand how your application progresses.
                  </p>
                </div>
              </div>

              <div className="mt-9 space-y-0">
                {[
                  {
                    number: "01",
                    title: "New Application",
                    description:
                      "Student submits admission details and required documents.",
                    color: "bg-[#16B8E8]",
                  },
                  {
                    number: "02",
                    title: "Under Review",
                    description:
                      "Academy staff checks the submitted information.",
                    color: "bg-[#F5B91B]",
                  },
                  {
                    number: "03",
                    title: "Approved",
                    description:
                      "Admission is confirmed by the academy.",
                    color: "bg-emerald-400",
                  },
                ].map((step, index) => (
                  <div key={step.number} className="relative flex gap-5 pb-9 last:pb-0">
                    <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm font-black text-white">
                      {step.number}
                    </div>
                    {index !== 2 && (
                      <div className="absolute left-[21px] top-12 h-[calc(100%-35px)] w-px bg-white/15" />
                    )}
                    <div className="pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h4 className="text-base font-extrabold">
                          {step.title}
                        </h4>
                        <span
                          className={`h-2 w-2 rounded-full ${step.color}`}
                        />
                      </div>
                      <p className="mt-2 text-xs leading-6 text-blue-100/55">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => openEnrollment("")}
                className="mt-9 flex w-full items-center justify-center gap-3 rounded-xl bg-[#F5B91B] py-4 text-sm font-black text-[#082B59] transition hover:bg-white"
              >
                Start Your Application
                <Icon name="arrow" size={17} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          ACADEMY STRENGTHS
      ===================================================== */}

      <section className="bg-[#f6f8fc] py-24 sm:py-28">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
          <div className="ox-reveal mx-auto max-w-2xl text-center">
            <span className="text-xs font-black uppercase tracking-[.22em] text-[#16B8E8]">
              WHY OXFORD ACADEMY
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-[#082B59] sm:text-5xl">
              Learning With a <span className="text-[#16B8E8]">Purpose.</span>
            </h2>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: "laptop",
                title: "Hands-On Lab Workstations",
                text: "Emphasis on practical computer usage and guided hands-on learning.",
              },
              {
                icon: "graduation",
                title: "Experienced Trainers",
                text: "Learn through guidance, structured lessons, and practical exercises.",
              },
              {
                icon: "check",
                title: "Certificate Opportunities",
                text: "Certificate arrangements according to the academy's course and assessment policy.",
              },
              {
                icon: "calendar",
                title: "Weekday Session Schedule",
                text: "Three weekday sessions, subject to availability.",
              },
              {
                icon: "users",
                title: "Student-Focused Learning",
                text: "A supportive environment focused on skill development and progress.",
              },
              {
                icon: "location",
                title: "Nushki Campus",
                text: "A local learning destination for students interested in computer education.",
              },
            ].map((item) => (
              <article
                key={item.title}
                className="ox-reveal group rounded-[23px] border border-slate-200/70 bg-white p-7 transition duration-500 hover:-translate-y-2 hover:shadow-xl hover:shadow-[#082B59]/10"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf7fc] text-[#079bc8] transition group-hover:bg-[#082B59] group-hover:text-[#F5B91B]">
                  <Icon name={item.icon} size={25} />
                </div>
                <h3 className="mt-6 text-lg font-extrabold text-[#082B59]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-500">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================
          5. CONTACT / CTA
      ===================================================== */}

      <section id="contact" className="relative overflow-hidden bg-white py-24">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16">
          <div className="ox-reveal relative overflow-hidden rounded-[30px] bg-[#082B59] px-7 py-14 sm:px-12 lg:px-16">
            <div className="absolute -right-20 -top-40 h-96 w-96 rounded-full border-[50px] border-white/5" />
            <div className="absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-[#16B8E8]/10 blur-[70px]" />

            <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_auto]">
              <div>
                <span className="text-xs font-black uppercase tracking-[.2em] text-[#F5B91B]">
                  LET'S CONNECT
                </span>
                <h2 className="mt-4 max-w-2xl text-3xl font-black leading-tight text-white sm:text-5xl">
                  Ready to Take the Next Step?
                </h2>
                <p className="mt-5 max-w-xl text-sm leading-8 text-blue-100/70">
                  Visit Oxford Computer Center & Oxford Academy Nushki and
                  explore opportunities to learn, grow, and excel.
                </p>
              </div>

              <div className="relative flex flex-wrap gap-3 lg:flex-col">
                <button
                  onClick={() => openEnrollment("")}
                  className="rounded-xl bg-[#F5B91B] px-7 py-4 text-sm font-black text-[#082B59] transition hover:bg-white"
                >
                  Enroll Now ↗
                </button>
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-white/30 px-7 py-4 text-center text-sm font-bold text-white transition hover:bg-white/10"
                  >
                    WhatsApp Us
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer ref={footerRef} className="bg-[#04172f] text-white">
        <div className="mx-auto max-w-[1440px] px-5 pb-8 pt-16 sm:px-10 lg:px-16">
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-3">
                <AcademyCrest className="h-20 w-20 sm:h-24 sm:w-24" />
                <div>
                  <h3 className="text-sm font-black tracking-wide">
                    OXFORD COMPUTER CENTER
                  </h3>
                  <p className="mt-1 text-[10px] font-bold tracking-widest text-cyan-200">
                    OXFORD ACADEMY NUSHKI
                  </p>
                </div>
              </div>

              <p className="mt-6 max-w-sm text-sm leading-7 text-blue-100/55">
                Empowering learners through computer education, creative
                technology, and practical digital skills since 2015.
              </p>

              <p className="mt-5 text-xl text-[#F5B91B]">
                {ACADEMY.motto}
              </p>
              <p className="mt-2 text-xs font-bold tracking-widest text-white/60">
                LEARN • GROW • EXCEL
              </p>
            </div>

            {/* Links */}
            <div>
              <h4 className="text-sm font-black uppercase tracking-wider text-[#F5B91B]">
                Quick Links
              </h4>
              <div className="mt-6 flex flex-col gap-4">
                {[
                  ["Home", "#home"],
                  ["Oxford Computer Lab", "#labs"],
                  ["Courses", "#courses"],
                  ["Admissions", "#admissions"],
                  ["Contact Us", "#contact"],
                ].map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    className="w-fit text-sm text-blue-100/60 transition hover:translate-x-1 hover:text-[#16B8E8]"
                  >
                    {label}
                  </a>
                ))}
              </div>
            </div>

            {/* Courses */}
            <div>
              <h4 className="text-sm font-black uppercase tracking-wider text-[#F5B91B]">
                Our Courses
              </h4>
              <div className="mt-6 flex flex-col gap-4">
                {COURSES.map((course) => (
                  <button
                    key={course.id}
                    onClick={() => {
                      selectCategory(course.category);
                      scrollToCourses();
                    }}
                    className="w-fit text-left text-sm text-blue-100/60 transition hover:translate-x-1 hover:text-[#16B8E8]"
                  >
                    {course.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Contact */}
            <div>
              <h4 className="text-sm font-black uppercase tracking-wider text-[#F5B91B]">
                Contact Information
              </h4>

              <div className="mt-6 space-y-5">
                <div className="flex items-start gap-3">
                  <Icon name="location" className="shrink-0 text-[#16B8E8]" />
                  <p className="text-sm leading-6 text-blue-100/60">
                    {ACADEMY.address}
                  </p>
                </div>

                {ACADEMY.phone && (
                  <div className="flex items-center gap-3">
                    <Icon name="phone" className="text-[#16B8E8]" />
                    <a
                      href={`tel:${ACADEMY.phone}`}
                      className="text-sm text-blue-100/60 hover:text-white"
                    >
                      {ACADEMY.phone}
                    </a>
                  </div>
                )}

                {ACADEMY.email && (
                  <div className="flex items-center gap-3">
                    <Icon name="mail" className="text-[#16B8E8]" />
                    <a
                      href={`mailto:${ACADEMY.email}`}
                      className="break-all text-sm text-blue-100/60 hover:text-white"
                    >
                      {ACADEMY.email}
                    </a>
                  </div>
                )}

                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#16a66a]/15 px-4 py-3 text-xs font-bold text-emerald-300 transition hover:bg-[#16a66a]/30"
                  >
                    <Icon name="phone" size={16} />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="mt-14 flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-7 text-center sm:flex-row sm:text-left">
            <p className="text-xs text-blue-100/40">
              © {CURRENT_YEAR} Oxford Computer Center & Oxford
              Academy Nushki. All rights reserved.
            </p>

            <div className="flex items-center gap-2 text-xs text-blue-100/40">
              <span>Designed with purpose</span>
              <span className="text-[#F5B91B]">✦</span>
              <span>Built for learning</span>
            </div>

            {/* Developer information */}
            <button
              onClick={() => setDeveloperOpen(true)}
              className="group flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-blue-100/50 transition hover:border-[#16B8E8]/50 hover:text-white"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[10px] text-[#F5B91B]">
                i
              </span>
              Developer Info
            </button>
          </div>
        </div>
      </footer>

      {/* =====================================================
          ENROLLMENT MODAL
      ===================================================== */}

      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title="Student Enrollment"
        wide
        compact
      >
        <div className="mb-3">
          <p className="text-sm leading-6 text-slate-500">
            Complete the following information to begin your admission
            application at Oxford Academy Nushki.
          </p>
        </div>
        <EnrollmentForm
          selectedCourse={selectedCourse}
          adminCourses={adminCourses}
          onClose={() => setEnrollOpen(false)}
        />
      </Modal>

      {/* =====================================================
          DEVELOPER MODAL
      ===================================================== */}

      <Modal
        open={developerOpen}
        onClose={() => setDeveloperOpen(false)}
        title="Developer Profile"
      >
        <div className="text-center">
          <div className="mx-auto h-28 w-28 overflow-hidden rounded-[30px] border-4 border-[#F5B91B]/70 bg-gradient-to-br from-[#082B59] to-[#16B8E8] shadow-lg sm:h-32 sm:w-32">
            {developerPortraitFailed
              ? <div className="grid h-full w-full place-items-center text-4xl font-black text-white">M</div>
              : <img src={developerPortrait} alt={DEVELOPER.name} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setDeveloperPortraitFailed(true)} />}
          </div>

          <h3 className="mt-6 text-2xl font-black text-[#082B59]">
            {DEVELOPER.name}
          </h3>

          <p className="mt-2 inline-block rounded-full bg-cyan-50 px-4 py-2 text-xs font-bold text-[#079bc8]">
            {DEVELOPER.specialty}
          </p>

          <div className="mt-7 space-y-3 text-left">
            <a
              href={`mailto:${DEVELOPER.email}`}
              className="flex items-center gap-4 rounded-xl bg-slate-50 p-4 transition hover:bg-cyan-50"
            >
              <span className="rounded-lg bg-white p-3 text-[#16B8E8] shadow-sm">
                <Icon name="mail" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Email
                </p>
                <p className="mt-1 break-all text-sm font-bold text-[#082B59]">
                  {DEVELOPER.email}
                </p>
              </div>
            </a>

            <a
              href={`tel:${DEVELOPER.phone}`}
              className="flex items-center gap-4 rounded-xl bg-slate-50 p-4 transition hover:bg-cyan-50"
            >
              <span className="rounded-lg bg-white p-3 text-[#16B8E8] shadow-sm">
                <Icon name="phone" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Contact
                </p>
                <p className="mt-1 text-sm font-bold text-[#082B59]">
                  {DEVELOPER.phone}
                </p>
              </div>
            </a>
          </div>

          <p className="mt-7 text-xs leading-6 text-slate-400">
            Website design, system architecture, and development.
          </p>
        </div>
      </Modal>

      <RoleAssistant
        role="public"
        triggerLabel="Have a question? Ask here"
        className="!left-auto !right-4 !bottom-[5.75rem] sm:!right-6"
        context={{
          courses: adminCourses.length ? adminCourses : COURSES.map((course) => ({ name: course.title, fee: STANDARD_COURSE_FEE })),
          sessions: adminSessions.length ? adminSessions : sessionOverview,
        }}
      />

      {/* Floating enrollment shortcut */}
      <button
        onClick={() => openEnrollment("")}
        aria-label="Apply for admission"
        aria-hidden={hideApplyShortcut}
        tabIndex={hideApplyShortcut ? -1 : 0}
        className={`fixed bottom-5 right-5 z-40 flex h-14 items-center gap-3 rounded-full bg-[#F5B91B] px-5 text-sm font-black text-[#082B59] shadow-xl shadow-[#082B59]/20 transition duration-300 ease-out hover:-translate-y-1 hover:bg-white motion-reduce:transition-none ${
          hideApplyShortcut ? "pointer-events-none translate-y-4 opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <Icon name="graduation" size={21} />
        <span className="hidden sm:inline">Apply Now</span>
      </button>
    </div>
  );
}
