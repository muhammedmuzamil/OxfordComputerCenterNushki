const FOUNDATION_QUESTIONS = [
  { id: "foundation-files", prompt: "Describe how you would create a folder, save a document inside it, and find that document later.", keywords: ["folder", "save", "file", "document", "name"] },
  { id: "foundation-practice", prompt: "Tell us about a computer task you have completed yourself and the steps you followed.", keywords: ["computer", "step", "practice", "keyboard", "mouse", "program"] },
  { id: "foundation-problem", prompt: "If a computer task does not work the first time, explain how you would investigate and try again.", keywords: ["check", "error", "try", "problem", "search", "help"] },
  { id: "foundation-typing", prompt: "Explain how you currently use a keyboard, mouse, and files, and what you want to improve.", keywords: ["keyboard", "mouse", "file", "typing", "practice", "improve"] },
  { id: "foundation-goal", prompt: "Describe a digital task you hope to do confidently after learning computer basics.", keywords: ["document", "internet", "email", "typing", "computer", "practice"] },
];
const COURSE_QUESTION_BANKS = [
  { match: /design|graphic|brand|illustrat|photoshop|coreldraw/, keywords: ["layer", "image", "color", "layout", "vector", "design", "photoshop", "illustrator", "coreldraw", "export"], questions: [
    { id: "design-layers", prompt: "Explain how you would prepare a layered design so text, images, and colors can be edited separately.", keywords: ["layer", "text", "image", "color", "edit"] },
    { id: "design-layout", prompt: "Describe how you would arrange a headline, image, and supporting details into a readable poster layout.", keywords: ["layout", "headline", "contrast", "alignment", "readable"] },
    { id: "design-assets", prompt: "Tell us how you would choose or create a suitable image and export it for a social media post.", keywords: ["image", "resolution", "export", "format", "social"] },
    { id: "design-vector", prompt: "Explain what you understand about vector artwork and when you might use it in a logo.", keywords: ["vector", "logo", "scale", "shape", "illustrator"] },
    { id: "design-feedback", prompt: "Describe how you would use feedback to improve a design while keeping it consistent.", keywords: ["feedback", "color", "font", "alignment", "consistent"] },
  ] },
  { match: /video|edit|content|film/, keywords: ["clip", "timeline", "audio", "cut", "transition", "export", "frame", "story", "edit"], questions: [
    { id: "video-timeline", prompt: "Describe how you would arrange video clips on a timeline to tell a clear short story.", keywords: ["clip", "timeline", "story", "sequence", "cut"] },
    { id: "video-audio", prompt: "Explain how you would check and balance spoken audio and background music in an edit.", keywords: ["audio", "voice", "music", "volume", "balance"] },
    { id: "video-export", prompt: "Tell us what you would consider when exporting a video for a phone or social platform.", keywords: ["export", "resolution", "format", "frame", "phone"] },
    { id: "video-transitions", prompt: "Describe when a cut or transition helps a video and how you would avoid distracting effects.", keywords: ["cut", "transition", "pace", "story", "effect"] },
    { id: "video-revision", prompt: "Explain how you would find and correct a mistake in a video project without losing earlier work.", keywords: ["timeline", "project", "save", "edit", "review"] },
  ] },
  { match: /web|react|frontend|code|javascript|html/, keywords: ["html", "css", "javascript", "code", "browser", "debug", "responsive", "react", "file", "web"], questions: [
    { id: "web-structure", prompt: "Explain how HTML and CSS work together to create a page that is easy to read on a phone.", keywords: ["html", "css", "structure", "responsive", "phone"] },
    { id: "web-debug", prompt: "Describe the steps you would take when a button on your web page does not work.", keywords: ["browser", "console", "debug", "code", "test"] },
    { id: "web-content", prompt: "Tell us how you would organize a small website into pages and make its navigation understandable.", keywords: ["page", "link", "navigation", "structure", "content"] },
    { id: "web-files", prompt: "Explain how you would keep the files and images for a website organized while you build it.", keywords: ["folder", "file", "image", "path", "project"] },
    { id: "web-interaction", prompt: "Describe a useful interaction you could build with JavaScript and how you would check it works.", keywords: ["javascript", "event", "button", "test", "browser"] },
  ] },
  { match: /office|word|excel|powerpoint|account|spreadsheet/, keywords: ["word", "excel", "powerpoint", "document", "spreadsheet", "formula", "cell", "slide", "format"], questions: [
    { id: "office-document", prompt: "Describe how you would format a clear document with headings, lists, and a page layout.", keywords: ["word", "heading", "list", "format", "document"] },
    { id: "office-data", prompt: "Explain how you would organize a small table of information and check a total in a spreadsheet.", keywords: ["excel", "cell", "row", "column", "formula", "total"] },
    { id: "office-presentation", prompt: "Tell us how you would prepare a short presentation that is readable and easy to follow.", keywords: ["powerpoint", "slide", "headline", "image", "readable"] },
    { id: "office-files", prompt: "Explain how you would save and name versions of your office files so you can find the latest one.", keywords: ["save", "folder", "name", "version", "file"] },
    { id: "office-data-use", prompt: "Describe one way you could use Word, Excel, or PowerPoint for a study or work task.", keywords: ["word", "excel", "powerpoint", "document", "spreadsheet", "presentation"] },
  ] },
];

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function createReadinessQuestions(course = "", previousQuestions = []) {
  const normalizedCourse = String(course || "").trim().toLowerCase();
  const bank = COURSE_QUESTION_BANKS.find((entry) => entry.match.test(normalizedCourse)) || {
    match: /.*/, keywords: ["computer", "file", "save", "keyboard", "mouse", "practice"], questions: FOUNDATION_QUESTIONS,
  };
  const selected = shuffle(bank.questions).slice(0, 3);
  const previousIds = new Set(previousQuestions.map((question) => question.id));
  if (selected.length === 3 && selected.every((question) => previousIds.has(question.id))) {
    const replacement = shuffle(bank.questions.filter((question) => !selected.some((item) => item.id === question.id)))[0];
    if (replacement) selected[2] = replacement;
  }
  return selected.map((question) => ({ ...question, course: String(course || "").trim() }));
}

function responseScore(answer, question, courseKeywords) {
  const words = String(answer || "").trim().toLowerCase().match(/[a-z0-9]+/g) || [];
  if (!words.length) return 0;
  const text = words.join(" ");
  const expected = [...new Set([...(question?.keywords || []), ...courseKeywords])];
  const relevantMatches = expected.filter((keyword) => text.includes(keyword)).length;
  const detailScore = Math.min(35, words.length * 3);
  const relevanceScore = expected.length ? Math.min(55, (relevantMatches / Math.min(expected.length, 5)) * 55) : 0;
  const explanationScore = words.length >= 8 ? 10 : words.length >= 4 ? 5 : 0;
  return Math.min(100, Math.round(detailScore + relevanceScore + explanationScore));
}

export function calculateReadiness(answers = {}, course = "", questions = []) {
  if (!Array.isArray(questions) || questions.length !== 3 || questions.some((question) => String(answers[question.id] || "").trim().length < 12)) {
    return { readinessPercent: null, readinessStatus: "Not assessed", skillLevel: "Not assessed", skillLevelAssessment: "All three written answers are required for an assessment.", prerequisiteCourse: "", advanced: false, answerScores: {} };
  }
  const normalizedCourse = String(course || "").toLowerCase();
  const advanced = /graphic|design|video|web|react|frontend|brand|content/.test(normalizedCourse);
  const courseBank = COURSE_QUESTION_BANKS.find((entry) => entry.match.test(normalizedCourse));
  const courseKeywords = courseBank?.keywords || ["computer", "file", "save", "keyboard", "mouse", "practice"];
  const answerScores = Object.fromEntries(questions.map((question) => [question.id, responseScore(answers[question.id], question, courseKeywords)]));
  const readinessPercent = Math.round(Object.values(answerScores).reduce((total, score) => total + score, 0) / questions.length);
  const skillLevel = readinessPercent < 35 ? "Beginner" : readinessPercent < 60 ? "Developing" : readinessPercent < 80 ? "Working" : "Proficient";
  const needsPrerequisite = advanced && readinessPercent < 60;
  return {
    readinessPercent,
    readinessStatus: needsPrerequisite ? "Needs Prerequisite" : "Ready",
    skillLevel,
    skillLevelAssessment: `${skillLevel} estimated from three written responses about ${course || "computer skills"}; ${Object.values(answerScores).filter((score) => score >= 50).length} responses matched several course-related skills. This is an offline guidance estimate, not a formal examination.`,
    prerequisiteCourse: needsPrerequisite ? "Basic Computer" : "",
    advanced,
    answerScores,
  };
}
