import { useEffect, useMemo, useRef, useState } from "react";
import academyLogo from "../assets/oxford-logo.png";

const SITE = {
  name: "Oxford Computer Center & Oxford Academy Nushki",
  shortName: "Oxford Academy Nushki",
  established: "Est. 2015",
  city: "Nushki",
  province: "Balochistan",
  address: "Main Road, Nushki, Balochistan",
  phoneDisplay: "+92 300 0000000",
  whatsappDigits: "923000000000",
  email: "info@oxfordacademynushki.edu.pk",
  hours: "Mon – Sat: 8:00 AM – 6:00 PM",
  facebookUrl: "https://facebook.com",
};

const HERO_SLIDES = [
  {
    id: "admissions-2026",
    badge: "ADMISSIONS OPEN 2026 • EST. 2015",
    posterTag: "FLAGSHIP ACADEMY POSTER",
    title: "Oxford Academy Nushki",
    highlight: "Modern Tech & Digital Excellence.",
    subtitle:
      "Shaping skilled graduates in Nushki since 2015 with practical computer labs, AI-ready workflows, certified diplomas, and dedicated role-based student & staff portals.",
    image:
      "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1600&q=80",
    fallbackGradient: "from-[#050816] via-[#0d1f3c] to-[#132e59]",
    metrics: [
      { label: "Est. Heritage", value: "Since 2015" },
      { label: "Training Style", value: "Practical Lab" },
      { label: "Campus Role Portal", value: "Admin • Teacher • Student" },
    ],
    primaryCta: { label: "Explore Courses", href: "#courses" },
    secondaryCta: { label: "Enroll / Sign Up", action: "signup" },
  },
  {
    id: "computer-labs",
    badge: "COMPUTER LABS • NUSHKI",
    posterTag: "PRACTICAL WORKSTATION LABS",
    title: "Dedicated Computer Labs",
    highlight: "Hands-On Practice Every Day.",
    subtitle:
      "Individual student workstations, structured lab exercises, and guided instructor supervision so learners build real confidence rather than memorizing theory alone.",
    image:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=80",
    fallbackGradient: "from-[#060b19] via-[#0b2545] to-[#134074]",
    metrics: [
      { label: "Workstations", value: "Individual Systems" },
      { label: "Batch Shifts", value: "Morning & Evening" },
      { label: "Guidance", value: "Live Lab Support" },
    ],
    primaryCta: { label: "View Lab Rules", href: "#documentation" },
    secondaryCta: { label: "Student Portal Login", action: "login" },
  },
  {
    id: "ai-robotics",
    badge: "AI, AUTOMATION & FUTURE TECH",
    posterTag: "NEXT-GEN SKILLS POSTER",
    title: "AI, Coding & Robotics",
    highlight: "Prepared for Tomorrow's Tech.",
    subtitle:
      "Practical introduction to artificial intelligence tools, prompt workflows, modern web foundations, and smart systems tailored for ambitious learners in Balochistan.",
    image:
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1600&q=80",
    fallbackGradient: "from-[#050816] via-[#111d3a] to-[#1e3a8a]",
    metrics: [
      { label: "Focus Areas", value: "AI • Web • Automation" },
      { label: "Skill Level", value: "Beginner Friendly" },
      { label: "Career Path", value: "Freelance & Tech" },
    ],
    primaryCta: { label: "Browse Tech Courses", href: "#courses" },
    secondaryCta: { label: "Create Account", action: "signup" },
  },
  {
    id: "digital-portal",
    badge: "SMART CAMPUS ECOSYSTEM",
    posterTag: "UNIFIED PORTAL POSTER",
    title: "One Portal for Everyone",
    highlight: "Admin, Teacher & Student.",
    subtitle:
      "Seamless role-based access for administration, instructors, and students—keeping profiles, academic records, and workflows organized in one modern platform.",
    image:
      "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1600&q=80",
    fallbackGradient: "from-[#050816] via-[#0f172a] to-[#1e293b]",
    metrics: [
      { label: "Administrator", value: "Campus Oversight" },
      { label: "Faculty", value: "Classes & Guidance" },
      { label: "Students", value: "Account & Progress" },
    ],
    primaryCta: { label: "Log in to Portal", action: "login" },
    secondaryCta: { label: "Sign Up Now", action: "signup" },
  },
];

const BENTO_ITEMS = [
  {
    id: "legacy",
    span: "lg:col-span-7",
    dark: false,
    tag: "ESTABLISHED 2015 • NUSHKI",
    title: "A Decade of Trusted Digital Education in Nushki",
    description:
      "Oxford Computer Center & Oxford Academy Nushki has served students across Nushki and surrounding areas with disciplined instruction, accessible learning, and practical computer skills.",
    stat: "Est. 2015",
    statLabel: "Serving Nushki learners",
  },
  {
    id: "practical-first",
    span: "lg:col-span-5",
    dark: true,
    tag: "LAB-FIRST METHODOLOGY",
    title: "Learn by Doing on Real Systems",
    description:
      "Every module pairs clear concepts with hands-on computer lab practice, real files, and step-by-step skill building.",
    stat: "100%",
    statLabel: "Practical lab emphasis",
  },
  {
    id: "ai-modern",
    span: "lg:col-span-4",
    dark: false,
    tag: "AI & MODERN TOOLS",
    title: "Future-Ready Digital Fluency",
    description:
      "From office suites and web basics to AI-assisted productivity and freelancing readiness, students build relevant skills.",
    stat: "AI + IT",
    statLabel: "Modern curriculum tracks",
  },
  {
    id: "flexible-batches",
    span: "lg:col-span-4",
    dark: false,
    tag: "CONVENIENT SCHEDULES",
    title: "Morning & Evening Batches",
    description:
      "Designed around school, college, and daily routines so students can attend classes and lab sessions comfortably.",
    stat: "2 Shifts",
    statLabel: "Morning & Evening options",
  },
  {
    id: "role-portal",
    span: "lg:col-span-4",
    dark: true,
    tag: "ROLE-BASED ARCHITECTURE",
    title: "Dedicated Admin, Teacher & Student Views",
    description:
      "Authenticated accounts connect directly to each user's role with clean navigation and secure profile handling.",
    stat: "3 Roles",
    statLabel: "Admin • Teacher • Student",
  },
];

const COURSES = [
  {
    id: "cit",
    title: "CIT (Certificate in Information Technology)",
    category: "IT & Office",
    duration: "6 Months",
    shift: "Morning & Evening",
    summary:
      "Complete foundation in computer fundamentals, operating systems, office productivity, internet research, and practical lab skills.",
    modules: [
      "Computer Fundamentals & Operating Systems",
      "MS Word, Excel, PowerPoint & Document Formatting",
      "Internet, Email Etiquette & Cloud Basics",
      "Practical Lab Assignments & Final Assessment",
    ],
  },
  {
    id: "dit",
    title: "DIT (Diploma in Information Technology)",
    category: "IT & Office",
    duration: "1 Year",
    shift: "Morning & Evening",
    summary:
      "In-depth diploma program covering core computing, office automation, database/web fundamentals, and structured lab evaluations.",
    modules: [
      "Information Technology & System Architecture",
      "Advanced Office Suite & Data Organization",
      "Web & Programming Fundamentals",
      "Semester Lab Projects & Diploma Evaluation",
    ],
  },
  {
    id: "web-ai",
    title: "Web Development & AI Tools",
    category: "Web & AI",
    duration: "4 Months",
    shift: "Evening / Special Batch",
    summary:
      "Build responsive websites using HTML, CSS, and modern JavaScript while learning practical AI tools for coding, research, and productivity.",
    modules: [
      "Semantic HTML5, Modern CSS3 & Responsive Layouts",
      "Interactive JavaScript & UI Components",
      "AI Prompting, Research & Productivity Workflows",
      "Capstone Responsive Website Project",
    ],
  },
  {
    id: "graphic-freelancing",
    title: "Graphic Design & Freelancing",
    category: "Design & Freelancing",
    duration: "3 Months",
    shift: "Morning & Evening",
    summary:
      "Visual design principles, posters, social media creatives, brand identity basics, and practical freelancing profile preparation.",
    modules: [
      "Color Theory, Typography & Visual Hierarchy",
      "Posters, Banners & Social Media Graphics",
      "Portfolio Building & Client Communication",
      "Practical Design Showcase",
    ],
  },
  {
    id: "office-accounting",
    title: "Office Automation & Accounting",
    category: "IT & Office",
    duration: "3 Months",
    shift: "Morning & Evening",
    summary:
      "Practical spreadsheet modeling, reporting, invoicing templates, and organized digital record-keeping for offices and businesses.",
    modules: [
      "Spreadsheets, Formulas, Tables & Reports",
      "Business Documentation & Record Management",
      "Accuracy Audits & Workflow Templates",
      "Practical Office Case Study",
    ],
  },
  {
    id: "english-comm",
    title: "English Language & Digital Communication",
    category: "Language",
    duration: "3 Months",
    shift: "Morning & Evening",
    summary:
      "Build confident spoken and written English for academic growth, presentations, interviews, and clear digital communication.",
    modules: [
      "Spoken Fluency, Pronunciation & Listening",
      "Grammar in Context & Paragraph Writing",
      "Presentation & Interview Confidence",
      "Interactive Speaking & Writing Practice",
    ],
  },
];

const CATEGORIES = [
  "All Programs",
  "IT & Office",
  "Web & AI",
  "Design & Freelancing",
  "Language",
];

const DOCS = [
  {
    id: "about",
    tab: "About Academy",
    heading: "About Oxford Computer Center & Oxford Academy Nushki",
    meta: "Institutional Profile • Est. 2015 • Nushki, Balochistan",
    paragraphs: [
      "Founded in 2015 in Nushki, Oxford Computer Center & Oxford Academy Nushki focuses on practical, accessible, and disciplined education that equips students with real-world digital and academic capabilities.",
      "Our goal is to bridge the gap between classroom concepts and modern practical execution so students can study, practice, and grow with confidence.",
    ],
    points: [
      "Established in 2015 with a focus on practical skill development in Nushki.",
      "Structured learning environment combining theory, lab practice, and mentorship.",
      "Integrated digital portal supporting Admin, Teacher, and Student roles.",
    ],
  },
  {
    id: "admissions",
    tab: "Admissions & Rules",
    heading: "Admissions & Student Registration Guidelines",
    meta: "Enrollment Policy • Batch Allocation & Account Setup",
    paragraphs: [
      "Admissions open at the start of new academic sessions and course batches. Seats in specific shifts are allocated on a first-come, merit-of-commitment basis.",
      "Students can create their portal account online and complete campus registration details at the academy office in Nushki.",
    ],
    points: [
      "Bring B-Form / CNIC copy, previous academic document (if applicable), and passport photos.",
      "Select preferred course and shift (Morning or Evening) during registration.",
      "Keep your registered email/account credentials safe for portal access.",
    ],
  },
  {
    id: "exams",
    tab: "Exams & Certificates",
    heading: "Assessment, Attendance & Certification Policy",
    meta: "Academic Standards • Practical & Theory Evaluation",
    paragraphs: [
      "Certificates and diplomas are awarded to candidates who meet attendance expectations and complete coursework, lab tasks, and required assessments.",
      "Practical lab performance carries strong weight so certificates reflect genuine hands-on ability.",
    ],
    points: [
      "Regular attendance and active participation in lab sessions are required.",
      "Complete assigned practical tasks, projects, and scheduled evaluations.",
      "Official academy certificates are issued upon successful course completion.",
    ],
  },
  {
    id: "lab-conduct",
    tab: "Lab Code of Conduct",
    heading: "Computer Lab Code of Conduct & Safety",
    meta: "Lab Discipline • Workstation & Network Care",
    paragraphs: [
      "Computer labs are shared learning spaces. Every student is responsible for keeping their assigned workstation, keyboard, mouse, and desk clean and undamaged.",
      "Unauthorized software changes, tampering with system settings, or misuse of lab equipment is not permitted.",
    ],
    points: [
      "No food, drinks, or liquid containers near computers or lab equipment.",
      "Report any hardware, display, or software issue immediately to the lab instructor.",
      "Log out of personal accounts and shut down or leave stations tidy after use.",
    ],
  },
];

const LEADERSHIP = [
  {
    name: "Shabeer Azad",
    role: "Director & Administrator",
    badge: "ADMINISTRATION",
    bio: "Leads institutional vision, academic standards, student support, and administrative operations at Oxford Academy Nushki since its establishment.",
  },
  {
    name: "Sajjad Mengal",
    role: "Senior Instructor & Faculty",
    badge: "FACULTY & LABS",
    bio: "Guides students through structured coursework, practical computer lab exercises, and hands-on technical skill building.",
  },
];

const FAQS = [
  {
    q: "How do I log in or create an account on the portal?",
    a: "Click 'Log in' or 'Sign Up' in the top navigation bar (or 'Portal' on mobile). Once signed in, your profile role (admin, teacher, or student) determines your dashboard view.",
  },
  {
    q: "Are morning and evening batches available?",
    a: "Yes, most core programs offer Morning and Evening batch options subject to seat availability. Contact the Nushki campus for current batch timings.",
  },
  {
    q: "Do I need prior computer experience to join?",
    a: "No prior experience is required for beginner foundation programs like CIT, Office Automation, or English Language—classes start from the basics.",
  },
  {
    q: "How can I check course fees and exact schedule details?",
    a: "Use the quick inquiry form in the Contact section or reach out via phone/WhatsApp using the details configured in SITE.",
  },
  {
    q: "Will I receive a certificate after completing a course?",
    a: "Yes, students who fulfill attendance requirements and pass practical and theory assessments receive an academy certificate or diploma.",
  },
];

function Reveal({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`oa-reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export default function Home({ onLogin, onSignUp, onOpenAuth }) {
  const [logoError, setLogoError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [brokenImages, setBrokenImages] = useState({});
  const touchStartX = useRef(null);

  const [selectedCategory, setSelectedCategory] = useState("All Programs");
  const [activeCourse, setActiveCourse] = useState(null);

  const [activeDocId, setActiveDocId] = useState(DOCS[0].id);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const [inquiry, setInquiry] = useState({
    name: "",
    course: COURSES[0].title,
    shift: "Morning",
    message: "",
  });
  const [inquiryNotice, setInquiryNotice] = useState("");

  const goToAuth = useCallback(
    (mode = "login") => {
      setMobileMenuOpen(false);
      setActiveCourse(null);

      if (mode === "signup") {
        if (typeof onSignUp === "function") return onSignUp();
        if (typeof onOpenAuth === "function") return onOpenAuth("signup");
        window.location.assign("/signup");
        return;
      }

      if (typeof onLogin === "function") return onLogin();
      if (typeof onOpenAuth === "function") return onOpenAuth("login");
      window.location.assign("/login");
    },
    [onLogin, onSignUp, onOpenAuth]
  );

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setActiveCourse(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const filteredCourses = useMemo(() => {
    if (selectedCategory === "All Programs") return COURSES;
    return COURSES.filter((c) => c.category === selectedCategory);
  }, [selectedCategory]);

  const activeDoc = useMemo(
    () => DOCS.find((d) => d.id === activeDocId) || DOCS[0],
    [activeDocId]
  );

  const currentSlide = HERO_SLIDES[slideIndex];

  const nextSlide = () =>
    setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  const prevSlide = () =>
    setSlideIndex(
      (prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length
    );

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) nextSlide();
      else prevSlide();
    }
    touchStartX.current = null;
  };

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    const cleanDigits = (SITE.whatsappDigits || "").replace(/\D/g, "");
    const text = [
      `Assalam-o-Alaikum ${SITE.shortName},`,
      `Name: ${inquiry.name.trim() || "Student"}`,
      `Course: ${inquiry.course}`,
      `Preferred Shift: ${inquiry.shift}`,
      inquiry.message.trim() ? `Message: ${inquiry.message.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    if (!cleanDigits || cleanDigits === "923000000000") {
      setInquiryNotice(
        "Inquiry prepared! Update SITE.whatsappDigits in Home.jsx with your real WhatsApp number to launch WhatsApp directly."
      );
      return;
    }

    setInquiryNotice("");
    const url = `https://wa.me/${cleanDigits}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const navItems = [
    { label: "Home", href: "#top" },
    { label: "Highlights", href: "#highlights" },
    { label: "Courses", href: "#courses" },
    { label: "Documentation", href: "#documentation" },
    { label: "Faculty", href: "#faculty" },
    { label: "FAQ", href: "#faq" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <div
      id="top"
      className="w-full min-h-screen bg-[#050816] text-white overflow-x-hidden antialiased selection:bg-amber-400 selection:text-slate-950"
    >
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled
            ? "bg-[#050816]/85 backdrop-blur-2xl border-b border-white/10 shadow-lg shadow-black/30"
            : "bg-[#050816]/65 backdrop-blur-xl border-b border-white/5"
        }`}
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-3">
          <a
            href="#top"
            className="flex items-center gap-3 min-w-0 group focus:outline-none"
          >
            {!logoError ? (
              <img
                src={academyLogo}
                alt={SITE.shortName}
                onError={() => setLogoError(true)}
                className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl object-contain bg-white/95 p-1 ring-1 ring-white/20 shrink-0 transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-bold flex items-center justify-center shrink-0">
                OA
              </div>
            )}
            <div className="truncate">
              <div className="text-sm lg:text-[15px] font-semibold tracking-tight text-white truncate">
                {SITE.shortName}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {SITE.city} • {SITE.established}
              </div>
            </div>
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1 xl:gap-2"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3 py-2 rounded-lg text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => goToAuth("login")}
              className="px-4 py-2 rounded-full text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 border border-white/15 transition-all cursor-pointer"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => goToAuth("signup")}
              className="px-4 py-2 rounded-full text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-all shadow-sm cursor-pointer"
            >
              Sign Up
            </button>
          </div>

          <div className="flex md:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => goToAuth("login")}
              className="min-h-[40px] px-3.5 rounded-full text-xs font-semibold bg-amber-400 text-slate-950 active:scale-95 transition cursor-pointer"
            >
              Portal
            </button>
            <button
              type="button"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white transition cursor-pointer"
            >
              {mobileMenuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#070c1f]/98 backdrop-blur-2xl border-t border-white/10 px-4 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-slate-200 flex items-center transition"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => goToAuth("login")}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/5 text-sm font-medium text-white cursor-pointer"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => goToAuth("signup")}
                className="min-h-[46px] rounded-xl bg-amber-400 text-sm font-semibold text-slate-950 cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          </div>
        )}
      </header>

      <section
        aria-label="Featured Academy Showcase"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full min-h-[82vh] lg:min-h-[88vh] flex items-center overflow-hidden bg-[#050816]"
      >
        {!brokenImages[currentSlide.id] ? (
          <img
            key={currentSlide.id}
            src={currentSlide.image}
            alt={currentSlide.title}
            onError={() =>
              setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
            }
            className="absolute inset-0 w-full h-full object-cover object-center opacity-45 oa-ken-burns select-none pointer-events-none"
          />
        ) : (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${currentSlide.fallbackGradient}`}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#050816] via-[#050816]/70 to-[#050816]/55 pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-xs font-semibold tracking-wider text-amber-300">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                {currentSlide.badge}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-[4.25rem] font-bold tracking-[-0.03em] leading-[1.06] text-white">
                {currentSlide.title}{" "}
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-400 to-sky-300">
                  {currentSlide.highlight}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                {currentSlide.subtitle}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                {currentSlide.primaryCta.href ? (
                  <a
                    href={currentSlide.primaryCta.href}
                    className="min-h-[48px] px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-all"
                  >
                    {currentSlide.primaryCta.label}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToAuth(currentSlide.primaryCta.action)}
                    className="min-h-[48px] px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm sm:text-base inline-flex items-center justify-center transition-all cursor-pointer"
                  >
                    {currentSlide.primaryCta.label}
                  </button>
                )}

                {currentSlide.secondaryCta.href ? (
                  <a
                    href={currentSlide.secondaryCta.href}
                    className="min-h-[48px] px-6 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-medium text-sm sm:text-base inline-flex items-center justify-center backdrop-blur-md transition-all"
                  >
                    {currentSlide.secondaryCta.label}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToAuth(currentSlide.secondaryCta.action)}
                    className="min-h-[48px] px-6 py-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-medium text-sm sm:text-base inline-flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
                  >
                    {currentSlide.secondaryCta.label}
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-slate-950/75 backdrop-blur-2xl border border-white/15 p-6 sm:p-7 shadow-2xl space-y-5">
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <span className="text-xs font-bold tracking-widest text-amber-400">
                    {currentSlide.posterTag}
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    0{slideIndex + 1} / 0{HERO_SLIDES.length}
                  </span>
                </div>

                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-sky-300 font-medium">
                    {SITE.name}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Practical Skills. Real Confidence.
                  </h2>
                </div>

                <div className="space-y-3">
                  {currentSlide.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 border border-white/10 px-4 py-3"
                    >
                      <span className="text-xs sm:text-sm text-slate-300">
                        {m.label}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-amber-300 text-right">
                        {m.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-1 flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {SITE.city}, {SITE.province}
                  </span>
                  <span>{SITE.hours}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Show slide ${idx + 1}: ${s.title}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === slideIndex
                      ? "w-9 bg-amber-400"
                      : "w-2.5 bg-white/30 hover:bg-white/55"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={prevSlide}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={nextSlide}
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition cursor-pointer"
              >
                →
              </button>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
          <div
            key={`${slideIndex}-${paused}`}
            className="h-full bg-amber-400 oa-progress-bar"
            style={{ animationPlayState: paused ? "paused" : "running" }}
          />
        </div>
      </section>

      <section
        id="highlights"
        className="w-full bg-slate-50 text-slate-950 py-16 lg:py-24 border-t border-slate-200/80"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <Reveal className="max-w-3xl mb-10 lg:mb-14">
            <p className="text-xs font-bold tracking-widest uppercase text-amber-600 mb-2">
              Why Oxford Academy Nushki
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-slate-950">
              Built for serious learning and modern digital skills.
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 lg:gap-6">
            {BENTO_ITEMS.map((item, index) => (
              <Reveal
                key={item.id}
                delay={index * 70}
                className={`${item.span} rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1 ${
                  item.dark
                    ? "bg-[#070d1f] text-white border border-slate-800"
                    : "bg-white text-slate-950 border border-slate-200/90 shadow-sm"
                }`}
              >
                <div className="space-y-3">
                  <span
                    className={`inline-block text-[11px] font-bold tracking-wider uppercase px-3 py-1 rounded-full ${
                      item.dark
                        ? "bg-amber-400/15 text-amber-300"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.tag}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                    {item.title}
                  </h3>
                  <p
                    className={`text-sm sm:text-base leading-relaxed ${
                      item.dark ? "text-slate-300" : "text-slate-600"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <div
                  className={`mt-6 pt-4 border-t flex items-baseline justify-between gap-2 ${
                    item.dark ? "border-white/10" : "border-slate-100"
                  }`}
                >
                  <span
                    className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                      item.dark ? "text-amber-400" : "text-slate-950"
                    }`}
                  >
                    {item.stat}
                  </span>
                  <span
                    className={`text-xs sm:text-sm ${
                      item.dark ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {item.statLabel}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        id="courses"
        className="w-full bg-white text-slate-950 py-16 lg:py-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-bold tracking-widest uppercase text-amber-600 mb-2">
                Academic & Technical Programs
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em] text-slate-950">
                Courses designed for practical mastery.
              </h2>
            </Reveal>

            <div className="flex items-center gap-2 overflow-x-auto oa-no-scrollbar pb-1">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                      active
                        ? "bg-slate-950 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCourses.map((course, idx) => (
              <Reveal
                key={course.id}
                delay={idx * 60}
                className="rounded-3xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-xl hover:shadow-slate-900/5 transition-all duration-300 p-6 sm:p-7 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-900">
                      {course.category}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {course.duration}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-950 tracking-tight">
                    {course.title}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {course.summary}
                  </p>

                  <ul className="space-y-2 pt-1">
                    {course.modules.slice(0, 3).map((mod) => (
                      <li
                        key={mod}
                        className="text-xs sm:text-sm text-slate-700 flex items-start gap-2"
                      >
                        <span className="text-amber-600 font-bold mt-0.5">
                          •
                        </span>
                        <span>{mod}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Shift:{" "}
                    <strong className="text-slate-800">{course.shift}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveCourse(course)}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium transition cursor-pointer"
                  >
                    Syllabus & Enroll
                  </button>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        id="documentation"
        className="w-full bg-[#060b19] text-white py-16 lg:py-24 border-t border-white/10"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <Reveal className="max-w-3xl mb-10 lg:mb-12">
            <p className="text-xs font-bold tracking-widest uppercase text-amber-400 mb-2">
              Official Academy Documentation
            </p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.03em]">
              Policies, guidelines & institutional overview.
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto oa-no-scrollbar pb-1">
              {DOCS.map((doc) => {
                const isSelected = doc.id === activeDoc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setActiveDocId(doc.id)}
                    className={`min-h-[46px] px-4 py-3 rounded-2xl text-left text-sm font-medium whitespace-nowrap lg:whitespace-normal transition cursor-pointer ${
                      isSelected
                        ? "bg-amber-400 text-slate-950 font-semibold"
                        : "bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
                    }`}
                  >
                    {doc.tab}
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-3xl bg-white/[0.04] border border-white/10 p-6 sm:p-8 lg:p-10 space-y-5">
              <div className="space-y-1.5 border-b border-white/10 pb-4">
                <p className="text-xs font-mono text-amber-300">
                  {activeDoc.meta}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  {activeDoc.heading}
                </h3>
              </div>

              <div className="space-y-4 text-slate-300 text-sm sm:text-base leading-relaxed">
                {activeDoc.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              <div className="pt-2 space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Key Guidelines
                </h4>
                <ul className="space-y-2">
                  {activeDoc.points.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2.5 text-sm text-slate-200 bg-white/5 rounded-xl px-4 py-3 border border-white/5"
                    >
                      <span className="text-amber-400 font-bold">✓</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="faculty"
        className="w-full bg-slate-50 text-slate-950 py-16 lg:py-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <Reveal className="max-w-2xl mb-10">
            <p className="text-xs font-bold tracking-widest uppercase text-amber-600 mb-2">
              Leadership & Faculty
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
              Guided by experienced leadership and instruction.
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {LEADERSHIP.map((person, idx) => (
              <Reveal
                key={person.name}
                delay={idx * 80}
                className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold tracking-wider px-3 py-1 rounded-full bg-slate-950 text-amber-400">
                    {person.badge}
                  </span>
                  <span className="text-xs text-slate-500">{SITE.city}</span>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-950">
                    {person.name}
                  </h3>
                  <p className="text-sm font-medium text-amber-700">
                    {person.role}
                  </p>
                </div>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {person.bio}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        id="faq"
        className="w-full bg-white text-slate-950 py-16 lg:py-24 border-t border-slate-200/80"
      >
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6">
          <Reveal className="text-center mb-10">
            <p className="text-xs font-bold tracking-widest uppercase text-amber-600 mb-2">
              Frequently Asked Questions
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-[-0.03em]">
              Answers to common student questions.
            </h2>
          </Reveal>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const open = openFaqIndex === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaqIndex(open ? -1 : idx)}
                    className="w-full min-h-[54px] px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-slate-950 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-lg font-normal text-slate-500 shrink-0">
                      {open ? "−" : "+"}
                    </span>
                  </button>
                  {open && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 pt-3 bg-white">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer
        id="contact"
        className="w-full bg-[#050816] text-white pt-16 lg:pt-20 pb-10 border-t border-white/10"
      >
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-14 border-b border-white/10">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex items-center gap-3">
                {!logoError ? (
                  <img
                    src={academyLogo}
                    alt={SITE.shortName}
                    className="w-10 h-10 rounded-xl object-contain bg-white p-1"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 font-bold flex items-center justify-center">
                    OA
                  </div>
                )}
                <div>
                  <div className="font-bold text-lg">{SITE.shortName}</div>
                  <div className="text-xs text-slate-400">
                    {SITE.established} • {SITE.city}, {SITE.province}
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-300 max-w-lg leading-relaxed">
                {SITE.name} — empowering students in {SITE.city} with practical
                computer lab training, modern digital skills, and role-based
                portal access.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                  <div className="text-xs text-slate-400">Campus Address</div>
                  <div className="font-medium text-white mt-1">
                    {SITE.address}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                  <div className="text-xs text-slate-400">Hours & Contact</div>
                  <div className="font-medium text-white mt-1">{SITE.hours}</div>
                  <div className="text-xs text-amber-300 mt-1">
                    {SITE.phoneDisplay}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => goToAuth("login")}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-medium transition cursor-pointer"
                >
                  Portal Login
                </button>
                <button
                  type="button"
                  onClick={() => goToAuth("signup")}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-semibold transition cursor-pointer"
                >
                  Create Student Account
                </button>
                <a
                  href={SITE.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 py-2 rounded-full border border-white/15 hover:bg-white/5 text-xs sm:text-sm text-slate-300 inline-flex items-center transition"
                >
                  Facebook Page ↗
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <form
                onSubmit={handleInquirySubmit}
                className="rounded-3xl bg-white/[0.04] border border-white/10 p-6 sm:p-7 space-y-4"
              >
                <h3 className="text-xl font-bold text-white">
                  Quick Admissions Inquiry
                </h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Prepare your inquiry details for admissions, batch timings, or
                  course guidance.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={inquiry.name}
                      onChange={(e) =>
                        setInquiry((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="Full name"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1.5">
                      Preferred Shift
                    </label>
                    <select
                      value={inquiry.shift}
                      onChange={(e) =>
                        setInquiry((prev) => ({
                          ...prev,
                          shift: e.target.value,
                        }))
                      }
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Evening">Evening</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1.5">
                    Program
                  </label>
                  <select
                    value={inquiry.course}
                    onChange={(e) =>
                      setInquiry((prev) => ({
                        ...prev,
                        course: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    {COURSES.map((c) => (
                      <option key={c.id} value={c.title}>
                        {c.title} ({c.duration})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1.5">
                    Question or Note
                  </label>
                  <textarea
                    rows={3}
                    value={inquiry.message}
                    onChange={(e) =>
                      setInquiry((prev) => ({
                        ...prev,
                        message: e.target.value,
                      }))
                    }
                    placeholder="Ask about batch start dates, fee details, or lab timings..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {inquiryNotice && (
                  <p className="text-xs text-amber-300 bg-amber-400/10 border border-amber-400/25 rounded-xl px-3.5 py-2.5">
                    {inquiryNotice}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition cursor-pointer"
                >
                  Send Inquiry via WhatsApp
                </button>
              </form>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>
              © {new Date().getFullYear()} {SITE.name}. All rights reserved.
            </span>
            <span>
              {SITE.city}, {SITE.province} • {SITE.established}
            </span>
          </div>
        </div>
      </footer>

      {activeCourse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeCourse.title}
          onClick={() => setActiveCourse(null)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white text-slate-950 p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  {activeCourse.category} • {activeCourse.duration}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-950 mt-1">
                  {activeCourse.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveCourse(null)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {activeCourse.summary}
            </p>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Course Syllabus Modules
              </h4>
              <ul className="space-y-2">
                {activeCourse.modules.map((mod, i) => (
                  <li
                    key={mod}
                    className="text-sm text-slate-800 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex items-center gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-slate-950 text-amber-400 text-xs font-bold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <span>{mod}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => goToAuth("signup")}
                className="flex-1 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition cursor-pointer"
              >
                Enroll / Create Account
              </button>
              <button
                type="button"
                onClick={() => setActiveCourse(null)}
                className="min-h-[44px] px-5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}