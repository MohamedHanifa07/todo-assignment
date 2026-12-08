import type { LanguageMode } from "@/components/ui-preferences-provider";

export interface BilingualPair {
  primary: string;
  secondary: string;
}

export function bilingual(
  lang: LanguageMode,
  en: string,
  ar: string
): BilingualPair {
  return lang === "ar"
    ? { primary: ar, secondary: en }
    : { primary: en, secondary: ar };
}

export const COPY = {
  brandTitle: {
    en: "Taskflow — Bilingual UAE Task Workspace",
    ar: "تاسك فلو — مساحة المهام التنفيذية الثنائية",
  },
  brandShort: {
    en: "Taskflow",
    ar: "تاسك فلو",
  },
  brandSubtitle: {
    en: "English & العربية • Fast Synced Personal Tasks",
    ar: "العربية و English • مهام شخصية سريعة ومتزامنة",
  },
  editionBadge: {
    en: "UAE Workspace • الإمارات",
    ar: "مساحة عمل الإمارات • UAE",
  },
  darkLabel: {
    en: "Dark",
    ar: "داكن",
  },
  lightLabel: {
    en: "Light",
    ar: "فاتح",
  },
  auth: {
    badge: {
      en: "Supabase Auth",
      ar: "مصادقة آمنة",
    },
    signInTab: {
      en: "Sign In",
      ar: "تسجيل الدخول",
    },
    signUpTab: {
      en: "Sign Up",
      ar: "إنشاء حساب",
    },
    welcomeBack: {
      en: "Welcome back",
      ar: "مرحباً بعودتك",
    },
    createAccountTitle: {
      en: "Create an account",
      ar: "إنشاء حساب جديد",
    },
    signInDesc: {
      en: "Sign in with your email and password to access your private workspace.",
      ar: "سجّل الدخول ببريدك الإلكتروني وكلمة المرور للوصول إلى مساحة مهامك الخاصة.",
    },
    signUpDesc: {
      en: "Create your account to sync tasks seamlessly across sessions.",
      ar: "أنشئ حسابك لمزامنة مهامك بسلاسة عبر جميع الجلسات.",
    },
    emailLabel: {
      en: "Email Address",
      ar: "البريد الإلكتروني",
    },
    emailPlaceholder: {
      en: "you@example.com / البريد الإلكتروني",
      ar: "البريد الإلكتروني / you@example.com",
    },
    passwordLabel: {
      en: "Password",
      ar: "كلمة المرور",
    },
    passwordPlaceholderSignIn: {
      en: "Enter your password / أدخل كلمة المرور",
      ar: "أدخل كلمة المرور / Enter your password",
    },
    passwordPlaceholderSignUp: {
      en: "Min. 6 characters / 6 أحرف على الأقل",
      ar: "6 أحرف على الأقل / Min. 6 characters",
    },
    signingIn: {
      en: "Signing in...",
      ar: "جارٍ تسجيل الدخول...",
    },
    creatingAccount: {
      en: "Creating account...",
      ar: "جارٍ إنشاء الحساب...",
    },
    createAccountBtn: {
      en: "Create Account",
      ar: "إنشاء الحساب",
    },
    noAccountPrompt: {
      en: "Don't have an account?",
      ar: "ليس لديك حساب؟",
    },
    haveAccountPrompt: {
      en: "Already have an account?",
      ar: "لديك حساب بالفعل؟",
    },
    missingFieldsError: {
      en: "Please enter both your email address and password.",
      ar: "يرجى إدخال البريد الإلكتروني وكلمة المرور معاً.",
    },
    shortPasswordError: {
      en: "Password must be at least 6 characters long.",
      ar: "يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.",
    },
    signUpSuccessInfo: {
      en: "Account created! Check your email inbox to confirm your address, then sign in.",
      ar: "تم إنشاء الحساب بنجاح! تفقد بريدك الإلكتروني لتأكيد العنوان ثم قم بتسجيل الدخول.",
    },
  },
  dashboard: {
    verifyingSession: {
      en: "Verifying session...",
      ar: "جارٍ التحقق من الجلسة...",
    },
    logout: {
      en: "Logout",
      ar: "تسجيل الخروج",
    },
    myTasks: {
      en: "My Tasks",
      ar: "مهامي",
    },
    myTasksDesc: {
      en: "Keep track of your daily priorities and check off items as you go.",
      ar: "تابع أولوياتك اليومية وأنجز مهامك أولاً بأول بوضوح وسرعة.",
    },
    signedInAs: {
      en: "Signed in as",
      ar: "مسجّل الدخول باسم",
    },
    total: {
      en: "Total",
      ar: "الإجمالي",
    },
    active: {
      en: "Active",
      ar: "النشطة",
    },
    completed: {
      en: "Completed",
      ar: "المكتملة",
    },
    addTaskTitle: {
      en: "Add a new task",
      ar: "إضافة مهمة جديدة",
    },
    addTaskDesc: {
      en: "Persisted via FastAPI and scoped privately to your authenticated account.",
      ar: "محفوظة عبر FastAPI ومخصصة بشكل خاص لحسابك الموثق.",
    },
    taskInputPlaceholder: {
      en: "What needs to be done? / ما الذي يجب إنجازه؟",
      ar: "ما الذي يجب إنجازه؟ / What needs to be done?",
    },
    descriptionPlaceholder: {
      en: "Optional description or actionable steps... / وصف اختياري أو خطوات عملية...",
      ar: "وصف اختياري أو خطوات عملية... / Optional description or actionable steps...",
    },
    aiAutocompleteBtn: {
      en: "AI Auto-Complete",
      ar: "إكمال ذكي بالذكاء الاصطناعي",
    },
    aiGenerating: {
      en: "Generating...",
      ar: "جارٍ التوليد...",
    },
    aiEmptyPromptError: {
      en: "Enter a short task idea first to use AI Auto-Complete.",
      ar: "أدخل فكرة قصيرة للمهمة أولاً لاستخدام الإكمال الذكي.",
    },
    addTaskBtn: {
      en: "Add Task",
      ar: "إضافة مهمة",
    },
    addingTask: {
      en: "Adding...",
      ar: "جارٍ الإضافة...",
    },
    filterAll: {
      en: "All",
      ar: "الكل",
    },
    filterActive: {
      en: "Active",
      ar: "النشطة",
    },
    filterCompleted: {
      en: "Completed",
      ar: "المكتملة",
    },
    refresh: {
      en: "Refresh",
      ar: "تحديث",
    },
    retry: {
      en: "Retry",
      ar: "إعادة المحاولة",
    },
    loadingTasks: {
      en: "Loading your tasks...",
      ar: "جارٍ تحميل مهامك...",
    },
    emptyAllTitle: {
      en: "No tasks yet",
      ar: "لا توجد مهام بعد",
    },
    emptyActiveTitle: {
      en: "No active tasks",
      ar: "لا توجد مهام نشطة",
    },
    emptyCompletedTitle: {
      en: "No completed tasks",
      ar: "لا توجد مهام مكتملة",
    },
    emptyAllDesc: {
      en: "Add your first task above to start tracking your work.",
      ar: "أضف مهمتك الأولى أعلاه لبدء تنظيم عملك.",
    },
    emptyFilteredDesc: {
      en: "Switch filters or add a new task to view items here.",
      ar: "بدّل عامل التصفية أو أضف مهمة جديدة لعرض العناصر هنا.",
    },
    statusDone: {
      en: "Done",
      ar: "مكتملة",
    },
    statusPending: {
      en: "Pending",
      ar: "قيد التنفيذ",
    },
    taskListTitle: {
      en: "Task List",
      ar: "قائمة المهام",
    },
  },
} as const;
