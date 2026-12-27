"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Language = "EN" | "BN";

interface Translations {
  // Nav & Common
  navHome: string;
  navServices: string;
  navProjects: string;
  navProcess: string;
  navDashboard: string;
  navAdmin: string;
  navLogin: string;
  navLogout: string;
  backHome: string;
  backWorkspace: string;
  allProjects: string;
  loading: string;
  save: string;
  saved: string;
  close: string;
  copy: string;
  copied: string;
  // Maintenance
  maintenanceTitle: string;
  maintenanceBody: string;
  maintenanceReopen: string;
  maintenanceOpenAuto: string;
  maintenanceActiveBadge: string;
  websiteOpen: string;
  // Homepage
  acceptingProjects: string;
  getStarted: string;
  createFirstProject: string;
  heroScroll: string;
  whatWeMake: string;
  servicesTitleA: string;
  servicesTitleB: string;
  servicesLead: string;
  service1Title: string;
  service1Desc: string;
  service2Title: string;
  service2Desc: string;
  service3Title: string;
  service3Desc: string;
  bestProjects: string;
  projectsTitleA: string;
  projectsTitleB: string;
  seeAll: string;
  processKicker: string;
  processTitleA: string;
  processTitleB: string;
  processLead: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  ctaKicker: string;
  ctaTitleA: string;
  ctaTitleB: string;
  requestModalKicker: string;
  requestModalTitleA: string;
  requestModalTitleB: string;
  requestModalDesc: string;
  fieldName: string;
  fieldEmail: string;
  fieldProjectName: string;
  fieldIdea: string;
  fieldPassword: string;
  fieldConfirmPassword: string;
  sendRequest: string;
  requestReceived: string;
  requestReceivedDesc: string;
  // Statuses
  statusPending: string;
  statusInProgress: string;
  statusQuestion: string;
  statusCompleted: string;
  statusPublished: string;
  // Auth
  authKicker: string;
  authSignupTab: string;
  authLoginTab: string;
  authSignupTitle: string;
  authLoginTitle: string;
  authSignupDesc: string;
  authGoogle: string;
  authOr: string;
  authPoint1: string;
  authPoint2: string;
  authPoint3: string;
  // Dashboard
  dashTitle: string;
  dashSubtitle: string;
  dashNewProject: string;
  dashYourProjects: string;
  dashCurrentProgress: string;
  dashNeedToTalk: string;
  dashOneMessageAway: string;
  dashCallUs: string;
  dashOpenProject: string;
  emptyTitle: string;
  emptyDesc: string;
  // Project Detail
  projectDescTitle: string;
  latestFromTeam: string;
  questionBanner: string;
  answerPlaceholder: string;
  submitAnswer: string;
  preparedKicker: string;
  preparedTitleA: string;
  preparedTitleB: string;
  preparedDesc: string;
  publishWebsite: string;
  publishedKicker: string;
  publishedTitleA: string;
  publishedTitleB: string;
  visitWebsite: string;
  conversationTitle: string;
  writeMessagePlaceholder: string;
  send: string;
  urlPendingHint: string;
  // Payment
  paymentTitle: string;
  paymentChoose: string;
  paymentSendTo: string;
  paymentTxId: string;
  paymentTxPlaceholder: string;
  paymentVerifyBtn: string;
  paymentAmountLabel: string;
  paymentOneTime: string;
  paymentHelp: string;
  paymentSmsNote: string;
  paymentSubmittedTitleA: string;
  paymentSubmittedTitleB: string;
  paymentSubmittedDesc: string;
  // Admin
  adminKicker: string;
  adminTitle: string;
  adminSubtitle: string;
  adminSiteSettings: string;
  adminAllRequests: string;
  adminOpenRequests: string;
  adminAwaitingPayment: string;
  adminPublishedCount: string;
  adminWebsiteStatus: string;
  adminTabChat: string;
  adminTabDetails: string;
  adminTabPayment: string;
  adminUpdateStatus: string;
  adminReplyLabel: string;
  adminQuestionLabel: string;
  adminScreenshotsLabel: string;
  adminFinalUrlLabel: string;
  adminSendUpdate: string;
  adminVerifyTitle: string;
  adminVerifyBtn: string;
  adminMaintenanceLabel: string;
  adminMaintenanceDesc: string;
  adminReopenDateLabel: string;
  adminSaveSettings: string;
}

const dict: Record<Language, Translations> = {
  EN: {
    navHome: "Home",
    navServices: "Services",
    navProjects: "Projects",
    navProcess: "Process",
    navDashboard: "My projects",
    navAdmin: "Admin",
    navLogin: "Login",
    navLogout: "Sign out",
    backHome: "Back home",
    backWorkspace: "Back to workspace",
    allProjects: "All projects",
    loading: "Loading...",
    save: "Save",
    saved: "Saved",
    close: "Close",
    copy: "Copy",
    copied: "Copied",
    maintenanceTitle: "Temporarily closed for maintenance",
    maintenanceBody:
      "We are updating our workspace and pausing new requests for a short period.",
    maintenanceReopen: "Scheduled to reopen on",
    maintenanceOpenAuto: "The website reopens automatically on this date.",
    maintenanceActiveBadge: "Maintenance",
    websiteOpen: "Open",
    acceptingProjects: "Accepting new projects",
    getStarted: "Get Started",
    createFirstProject: "Create your first project",
    heroScroll: "Scroll to explore",
    whatWeMake: "What we make",
    servicesTitleA: "From a blank page",
    servicesTitleB: "to your own place online.",
    servicesLead:
      "We build the digital home your idea deserves. Strategy, design, development and launch, handled in one clear process.",
    service1Title: "Business websites",
    service1Desc:
      "Fast, polished websites that make your business easy to trust and easier to find.",
    service2Title: "Personal brands",
    service2Desc:
      "A distinct online presence for your work, your story and the next opportunity.",
    service3Title: "Online stores",
    service3Desc:
      "Simple shopping experiences that keep the focus on what you sell.",
    bestProjects: "Our best projects",
    projectsTitleA: "Good work should",
    projectsTitleB: "feel like you.",
    seeAll: "See all projects",
    processKicker: "The process",
    processTitleA: "Start with the",
    processTitleB: "first sentence.",
    processLead:
      "You do not need a perfect brief. Send the rough idea, and we will help you find the shape inside it.",
    step1Title: "Describe it",
    step1Desc: "Share your idea in your own words.",
    step2Title: "Shape it",
    step2Desc: "We reply, ask questions and build with clear status updates.",
    step3Title: "Pay & Launch",
    step3Desc: "Verify bKash, Nagad, or Rocket payment to receive your live URL.",
    ctaKicker: "Your next chapter",
    ctaTitleA: "Have an idea?",
    ctaTitleB: "Let's make it real.",
    requestModalKicker: "Start a project",
    requestModalTitleA: "Tell us what you",
    requestModalTitleB: "want to build.",
    requestModalDesc:
      "Send the first version of your idea. We will save it as a pending request and follow up in your project space.",
    fieldName: "Your name",
    fieldEmail: "Email address",
    fieldProjectName: "Project name",
    fieldIdea: "Tell us what you want to build",
    fieldPassword: "Password",
    fieldConfirmPassword: "Confirm password",
    sendRequest: "Send request",
    requestReceived: "Request received.",
    requestReceivedDesc:
      "Thank you. Your project request is saved and the Jiroweb team will reply soon.",
    statusPending: "Pending web request",
    statusInProgress: "Building your project",
    statusQuestion: "Awaiting your answer",
    statusCompleted: "Website prepared",
    statusPublished: "Published and live",
    authKicker: "Your Jiroweb account",
    authSignupTab: "Create account",
    authLoginTab: "Log in",
    authSignupTitle: "Create your account",
    authLoginTitle: "Log in to Jiroweb",
    authSignupDesc:
      "Track requests, answer questions, review screenshots, and publish your finished website from one place.",
    authGoogle: "Continue with Google",
    authOr: "or",
    authPoint1: "Private project workspace",
    authPoint2: "Direct chat with Jiroweb team",
    authPoint3: "Live URL after payment verification",
    dashTitle: "Your project space.",
    dashSubtitle: "Everything about your website request, in one clear place.",
    dashNewProject: "New project",
    dashYourProjects: "Your projects",
    dashCurrentProgress: "Current progress",
    dashNeedToTalk: "Need to talk?",
    dashOneMessageAway: "We are one message away.",
    dashCallUs: "Call us",
    dashOpenProject: "Open project",
    emptyTitle: "Your first project starts here.",
    emptyDesc:
      "Share the idea, product, or business you want to bring online. We will take it from the first sentence to a live URL.",
    projectDescTitle: "Project description",
    latestFromTeam: "Latest from Jiroweb",
    questionBanner: "Admin asked a question",
    answerPlaceholder: "Type your answer for the Jiroweb team...",
    submitAnswer: "Send answer",
    preparedKicker: "Website prepared",
    preparedTitleA: "Ready for its",
    preparedTitleB: "new address.",
    preparedDesc:
      "We prepared your website and uploaded previews below. Complete payment to publish it and receive your live URL.",
    publishWebsite: "Publish website",
    publishedKicker: "Congratulations — live now",
    publishedTitleA: "Your website is",
    publishedTitleB: "published.",
    visitWebsite: "Open live website",
    conversationTitle: "Conversation",
    writeMessagePlaceholder: "Write a message or answer a question...",
    send: "Send",
    urlPendingHint: "URL preview (unlocked after payment verification)",
    paymentTitle: "Publish your website",
    paymentChoose: "Choose payment method",
    paymentSendTo: "Send payment to this number",
    paymentTxId: "Transaction ID",
    paymentTxPlaceholder: "Enter the ID from your SMS",
    paymentVerifyBtn: "Submit transaction ID",
    paymentAmountLabel: "Publishing amount",
    paymentOneTime: "One-time publishing payment",
    paymentHelp:
      "After sending money via bKash, Nagad, or Rocket, enter your Transaction ID. The admin will verify it and publish your URL.",
    paymentSmsNote:
      "Automated Google Messages SMS verification is planned for the upcoming Android app phase.",
    paymentSubmittedTitleA: "Payment sent",
    paymentSubmittedTitleB: "for review.",
    paymentSubmittedDesc:
      "We received your transaction ID. Once the admin verifies it, your final website URL will appear in your project space.",
    adminKicker: "Jiroweb control room",
    adminTitle: "Project requests.",
    adminSubtitle:
      "Review requests, chat with clients, verify payments, and publish live URLs.",
    adminSiteSettings: "Site settings",
    adminAllRequests: "All requests",
    adminOpenRequests: "Open requests",
    adminAwaitingPayment: "Awaiting verify",
    adminPublishedCount: "Published total",
    adminWebsiteStatus: "Website status",
    adminTabChat: "Conversation",
    adminTabDetails: "Project details",
    adminTabPayment: "Payment & URL",
    adminUpdateStatus: "Update status",
    adminReplyLabel: "Admin review / message to client",
    adminQuestionLabel: "Question for client (when status is Awaiting answer)",
    adminScreenshotsLabel: "Preview screenshot URLs (one per line)",
    adminFinalUrlLabel: "Final live URL",
    adminSendUpdate: "Send update",
    adminVerifyTitle: "Payment verification queue",
    adminVerifyBtn: "Verify & publish URL",
    adminMaintenanceLabel: "Maintenance mode",
    adminMaintenanceDesc: "Temporarily close public access & new requests",
    adminReopenDateLabel: "Auto reopen date & time",
    adminSaveSettings: "Save site settings",
  },
  BN: {
    navHome: "হোম",
    navServices: "সার্ভিস",
    navProjects: "প্রজেক্ট",
    navProcess: "প্রক্রিয়া",
    navDashboard: "আমার প্রজেক্ট",
    navAdmin: "অ্যাডমিন",
    navLogin: "লগইন",
    navLogout: "লগআউট",
    backHome: "হোমে ফিরুন",
    backWorkspace: "ওয়ার্কস্পেসে ফিরুন",
    allProjects: "সব প্রজেক্ট",
    loading: "লোড হচ্ছে...",
    save: "সেভ করুন",
    saved: "সেভ হয়েছে",
    close: "বন্ধ করুন",
    copy: "কপি",
    copied: "কপি হয়েছে",
    maintenanceTitle: "সাময়িক রক্ষণাবেক্ষণের জন্য বন্ধ রয়েছে",
    maintenanceBody:
      "আমরা ওয়েবসাইট আপডেট করছি এবং কিছু সময়ের জন্য নতুন রিকোয়েস্ট নেওয়া বন্ধ রেখেছি।",
    maintenanceReopen: "পুনরায় খোলার তারিখ",
    maintenanceOpenAuto: "এই তারিখে ওয়েবসাইট স্বয়ংক্রিয়ভাবে খুলে যাবে।",
    maintenanceActiveBadge: "বন্ধ আছে",
    websiteOpen: "চালু",
    acceptingProjects: "এখন নতুন প্রজেক্ট নেওয়া হচ্ছে",
    getStarted: "শুরু করুন",
    createFirstProject: "প্রথম প্রজেক্ট তৈরি করুন",
    heroScroll: "নিচে স্ক্রোল করুন",
    whatWeMake: "আমরা যা তৈরি করি",
    servicesTitleA: "শূন্য পাতা থেকে",
    servicesTitleB: "আপনার নিজস্ব ওয়েবসাইট।",
    servicesLead:
      "আপনার আইডিয়াকে একটি পরিষ্কার, দ্রুত এবং আধুনিক ওয়েবসাইটে রূপ দেই। ডিজাইন, ডেভেলপমেন্ট ও লঞ্চ—সব এক জায়গায়।",
    service1Title: "বিজনেস ওয়েবসাইট",
    service1Desc:
      "দ্রুত ও আকর্ষণীয় ওয়েবসাইট যা আপনার ব্যবসাকে আরও বিশ্বাসযোগ্য করে।",
    service2Title: "পার্সোনাল ব্র্যান্ড",
    service2Desc: "আপনার কাজ, পোর্টফোলিও ও গল্প তুলে ধরার অনন্য মাধ্যম।",
    service3Title: "অনলাইন স্টোর",
    service3Desc: "সহজ ও সুন্দর ই-কমার্স অভিজ্ঞতা যা বিক্রি বাড়াতে সাহায্য করে।",
    bestProjects: "আমাদের সেরা প্রজেক্টসমূহ",
    projectsTitleA: "ভালো কাজ মানেই",
    projectsTitleB: "আপনার নিজস্ব পরিচয়।",
    seeAll: "সব প্রজেক্ট দেখুন",
    processKicker: "কাজের ধাপ",
    processTitleA: "প্রথম বাক্য থেকেই",
    processTitleB: "শুরু করুন।",
    processLead:
      "সম্পূর্ণ পরিকল্পনা লাগবে না। আপনার আইডিয়াটি সহজভাবে লিখে পাঠান, বাকিটা আমরা গুছিয়ে নেব।",
    step1Title: "বর্ণনা করুন",
    step1Desc: "আপনার ভাষায় ওয়েবসাইটের আইডিয়াটি জানান।",
    step2Title: "তৈরি ও আপডেট",
    step2Desc: "আমরা প্রশ্ন করব এবং স্ট্যাটাস আপডেট সহ ওয়েবসাইট তৈরি করব।",
    step3Title: "পেমেন্ট ও লাইভ",
    step3Desc: "bKash, Nagad বা Rocket পেমেন্ট ভেরিফাই হলেই পাবেন লাইভ URL।",
    ctaKicker: "আপনার পরবর্তী অধ্যায়",
    ctaTitleA: "কোনো আইডিয়া আছে?",
    ctaTitleB: "চলুন বাস্তব করি।",
    requestModalKicker: "প্রজেক্ট শুরু করুন",
    requestModalTitleA: "কী বানাতে চান",
    requestModalTitleB: "তা আমাদের জানান।",
    requestModalDesc:
      "আপনার আইডিয়ার প্রথম খসড়া পাঠান। আমরা এটি Pending রিকোয়েস্ট হিসেবে সেভ করব এবং যোগাযোগ করব।",
    fieldName: "আপনার নাম",
    fieldEmail: "ইমেইল ঠিকানা",
    fieldProjectName: "প্রজেক্টের নাম",
    fieldIdea: "কী বানাতে চান তা লিখুন",
    fieldPassword: "পাসওয়ার্ড",
    fieldConfirmPassword: "পাসওয়ার্ড নিশ্চিত করুন",
    sendRequest: "রিকোয়েস্ট পাঠান",
    requestReceived: "রিকোয়েস্ট পাওয়া গেছে।",
    requestReceivedDesc:
      "ধন্যবাদ। আপনার প্রজেক্ট রিকোয়েস্ট সেভ হয়েছে, Jiroweb টিম শীঘ্রই উত্তর দেবে।",
    statusPending: "পেন্ডিং রিকোয়েস্ট",
    statusInProgress: "প্রজেক্ট তৈরি হচ্ছে",
    statusQuestion: "আপনার উত্তরের অপেক্ষায়",
    statusCompleted: "ওয়েবসাইট প্রস্তুত",
    statusPublished: "পাবলিশড ও লাইভ",
    authKicker: "আপনার Jiroweb অ্যাকাউন্ট",
    authSignupTab: "অ্যাকাউন্ট খুলুন",
    authLoginTab: "লগইন",
    authSignupTitle: "নতুন অ্যাকাউন্ট তৈরি করুন",
    authLoginTitle: "Jiroweb-এ লগইন করুন",
    authSignupDesc:
      "রিকোয়েস্ট ট্র্যাক করুন, প্রশ্নের উত্তর দিন, স্ক্রিনশট দেখুন এবং পেমেন্ট শেষে লাইভ URL পান।",
    authGoogle: "Google দিয়ে চালিয়ে যান",
    authOr: "অথবা",
    authPoint1: "ব্যক্তিগত প্রজেক্ট ওয়ার্কস্পেস",
    authPoint2: "Jiroweb টিমের সাথে সরাসরি চ্যাট",
    authPoint3: "পেমেন্ট ভেরিফিকেশনের পর লাইভ URL",
    dashTitle: "আপনার প্রজেক্ট স্পেস।",
    dashSubtitle: "আপনার ওয়েবসাইট রিকোয়েস্টের সব তথ্য এক জায়গায়।",
    dashNewProject: "নতুন প্রজেক্ট",
    dashYourProjects: "আপনার প্রজেক্টসমূহ",
    dashCurrentProgress: "বর্তমান অগ্রগতি",
    dashNeedToTalk: "কথা বলতে চান?",
    dashOneMessageAway: "আমরা একটি মেসেজ দূরেই আছি।",
    dashCallUs: "কল করুন",
    dashOpenProject: "প্রজেক্ট খুলুন",
    emptyTitle: "আপনার প্রথম প্রজেক্ট এখান থেকেই শুরু।",
    emptyDesc:
      "আপনার আইডিয়া, পণ্য বা ব্যবসার বিবরণ লিখুন। আমরা প্রথম বাক্য থেকে লাইভ URL পর্যন্ত নিয়ে যাব।",
    projectDescTitle: "প্রজেক্টের বিবরণ",
    latestFromTeam: "Jiroweb-এর সর্বশেষ বার্তা",
    questionBanner: "অ্যাডমিন একটি প্রশ্ন করেছেন",
    answerPlaceholder: "Jiroweb টিমের জন্য আপনার উত্তর লিখুন...",
    submitAnswer: "উত্তর পাঠান",
    preparedKicker: "ওয়েবসাইট প্রস্তুত",
    preparedTitleA: "পাবলিশের জন্য",
    preparedTitleB: "এখন তৈরি।",
    preparedDesc:
      "আমরা আপনার ওয়েবসাইট তৈরি করে নিচে প্রিভিউ দিয়েছি। লাইভ URL পেতে পেমেন্ট সম্পন্ন করুন।",
    publishWebsite: "ওয়েবসাইট পাবলিশ করুন",
    publishedKicker: "অভিনন্দন — এখন লাইভ",
    publishedTitleA: "আপনার ওয়েবসাইট",
    publishedTitleB: "পাবলিশ হয়েছে।",
    visitWebsite: "লাইভ ওয়েবসাইট দেখুন",
    conversationTitle: "কথোপকথন",
    writeMessagePlaceholder: "মেসেজ লিখুন বা প্রশ্নের উত্তর দিন...",
    send: "পাঠান",
    urlPendingHint: "URL প্রিভিউ (পেমেন্ট ভেরিফিকেশনের পর চালু হবে)",
    paymentTitle: "ওয়েবসাইট পাবলিশ করুন",
    paymentChoose: "পেমেন্ট মাধ্যম নির্বাচন করুন",
    paymentSendTo: "এই নম্বরে পেমেন্ট পাঠান",
    paymentTxId: "ট্রানজেকশন আইডি",
    paymentTxPlaceholder: "SMS থেকে পাওয়া Transaction ID লিখুন",
    paymentVerifyBtn: "ট্রানজেকশন আইডি সাবমিট করুন",
    paymentAmountLabel: "পাবলিশিং ফি",
    paymentOneTime: "এককালীন পাবলিশিং পেমেন্ট",
    paymentHelp:
      "bKash, Nagad অথবা Rocket-এ টাকা পাঠিয়ে Transaction ID লিখুন। অ্যাডমিন ভেরিফাই করে URL পাঠিয়ে দেবেন।",
    paymentSmsNote:
      "Google Messages থেকে স্বয়ংক্রিয় SMS ভেরিফিকেশন পরবর্তী Android অ্যাপ ধাপে যুক্ত হবে।",
    paymentSubmittedTitleA: "পেমেন্ট পাঠানো হয়েছে",
    paymentSubmittedTitleB: "যাচাইয়ের জন্য।",
    paymentSubmittedDesc:
      "আমরা আপনার Transaction ID পেয়েছি। অ্যাডমিন যাচাই করলেই আপনার চূড়ান্ত URL এখানে দেখা যাবে।",
    adminKicker: "Jiroweb কন্ট্রোল রুম",
    adminTitle: "প্রজেক্ট রিকোয়েস্টসমূহ।",
    adminSubtitle:
      "রিকোয়েস্ট দেখুন, চ্যাট করুন, পেমেন্ট যাচাই করুন এবং লাইভ URL পাবলিশ করুন।",
    adminSiteSettings: "সাইট সেটিংস",
    adminAllRequests: "সব রিকোয়েস্ট",
    adminOpenRequests: "চলমান রিকোয়েস্ট",
    adminAwaitingPayment: "ভেরিফিকেশন বাকি",
    adminPublishedCount: "মোট পাবলিশড",
    adminWebsiteStatus: "ওয়েবসাইট অবস্থা",
    adminTabChat: "কথোপকথন",
    adminTabDetails: "প্রজেক্টের তথ্য",
    adminTabPayment: "পেমেন্ট ও URL",
    adminUpdateStatus: "স্ট্যাটাস আপডেট",
    adminReplyLabel: "ক্লায়েন্টের জন্য বার্তা / রিভিউ",
    adminQuestionLabel: "ক্লায়েন্টের জন্য প্রশ্ন",
    adminScreenshotsLabel: "স্ক্রিনশট URL (প্রতি লাইনে একটি)",
    adminFinalUrlLabel: "চূড়ান্ত লাইভ URL",
    adminSendUpdate: "আপডেট পাঠান",
    adminVerifyTitle: "পেমেন্ট ভেরিফিকেশন তালিকা",
    adminVerifyBtn: "ভেরিফাই ও URL পাবলিশ",
    adminMaintenanceLabel: "মেইনটেন্যান্স মোড",
    adminMaintenanceDesc: "সাময়িকভাবে নতুন রিকোয়েস্ট ও সাইট বন্ধ রাখুন",
    adminReopenDateLabel: "স্বয়ংক্রিয়ভাবে খোলার তারিখ ও সময়",
    adminSaveSettings: "সেটিংস সেভ করুন",
  },
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("BN");

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("jiroweb_lang");
        if (saved === "BN" || saved === "EN") {
          setLanguageState(saved);
          document.documentElement.lang = saved === "BN" ? "bn" : "en";
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem("jiroweb_lang", lang);
      document.documentElement.lang = lang === "BN" ? "bn" : "en";
    } catch {
      // ignore
    }
  };

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      toggleLanguage: () => setLanguage(language === "EN" ? "BN" : "EN"),
      t: dict[language],
    }),
    [language]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
