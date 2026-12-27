import { createDocumentedPlaceholderSvg } from './placeholderSvg.js';

/**
 * Clearly marked SAMPLE / INITIAL seed content.
 * - Used as the initial dataset by `appwrite/scripts/seed.mjs` when provisioning Appwrite.
 * - Also serves as a read-only preview fallback ONLY when Appwrite env variables are not configured yet.
 * - Every single record is 100% editable through the Admin Dashboard once Appwrite is connected.
 * - Contains NO fabricated metrics, fake ratings, or invented personal credentials.
 */

export const SAMPLE_PROFILE = {
  $id: 'main_profile',
  fullName: 'MJ',
  monogram: 'MJ',
  roleTitle: 'Software Engineering Undergraduate & Aspiring Software Engineer',
  location: 'Sri Lanka',
  timezone: 'Asia/Colombo',
  email: 'hello@yourdomain.com',
  phone: '',
  availabilityStatus: 'Open to Software Engineering Internships & Collaborations',
  availableForWork: true,
  avatarFileId: '',
  avatarUrl: '',
  resumeFileId: '',
  resumeUrl: '',
  resumeFileName: 'MJ-Software-Engineering-CV.pdf',
  shortBio:
    'Software Engineering undergraduate focused on building reliable full-stack applications, AI-assisted platforms, and accessible user interfaces with modern web technologies.',
  isSample: true,
};

export const SAMPLE_HERO = {
  $id: 'main_hero',
  displayTextLeft: 'MJ',
  displayTextRight: 'DEV',
  topLeftTag: '2026',
  topRightTag: 'Software Engineering',
  badgeText: 'Software Engineering Undergraduate',
  headlinePrefix: 'Building',
  headlineMain: 'Software Systems',
  highlightLabel: '',
  subStatement:
    'Software Engineering undergraduate focused on creating modern full-stack web applications, AI-powered platforms, and refined user interfaces.',
  primaryCtaLabel: 'View Projects',
  primaryCtaHref: '/projects',
  secondaryCtaLabel: 'Contact Me',
  secondaryCtaHref: '/contact',
  portraitFileId: '',
  portraitUrl: '',
  isSample: true,
};

export const SAMPLE_ABOUT = {
  $id: 'main_about',
  headline: 'Software Engineering undergraduate crafting modern, reliable',
  leadParagraph:
    'full-stack web applications, AI-assisted platforms, and refined user experiences.',
  background:
    'My academic journey and hands-on projects span full-stack web development, database modeling, authentication security, AI-assisted workflows, and interactive frontend engineering. I enjoy owning features end-to-end—from system architecture and API design to responsive typography and motion.',
  careerObjectives:
    'Seeking a Software Engineering internship or junior engineering role where I can contribute to production systems, collaborate with experienced engineers, and continue deepening my skills in full-stack architecture, cloud services, and applied AI.',
  engineeringInterests: [
    'Full-Stack Web Architecture',
    'Applied AI & Intelligent Platforms',
    'Authentication & Application Security',
    'Design Systems & Motion Engineering',
  ],
  strengths: [
    'Clean, modular component architecture',
    'Database design & backend integration',
    'Attention to UI/UX detail and accessibility',
    'Collaborative Git workflows & documentation',
  ],
  problemSolvingApproach:
    'I start by understanding the domain constraints and user workflow, design a clear data model and security boundary first, iterate with clean testable modules, and verify edge cases across devices before shipping.',
  isSample: true,
};

export const SAMPLE_SKILL_CATEGORIES = [
  { $id: 'cat_lang', name: 'Programming Languages', slug: 'programming-languages', displayOrder: 1, isVisible: true },
  { $id: 'cat_fe', name: 'Frontend Development', slug: 'frontend-development', displayOrder: 2, isVisible: true },
  { $id: 'cat_be', name: 'Backend Development', slug: 'backend-development', displayOrder: 3, isVisible: true },
  { $id: 'cat_db', name: 'Database Management', slug: 'database-management', displayOrder: 4, isVisible: true },
  { $id: 'cat_ui', name: 'UI/UX Design', slug: 'ui-ux-design', displayOrder: 5, isVisible: true },
  { $id: 'cat_tools', name: 'Tools & Platforms', slug: 'tools-and-platforms', displayOrder: 6, isVisible: true },
  { $id: 'cat_prac', name: 'Development Practices', slug: 'development-practices', displayOrder: 7, isVisible: true },
];

export const SAMPLE_SKILLS = [
  { $id: 'sk_js', name: 'JavaScript', iconKey: 'javascript', categorySlug: 'programming-languages', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 1, isVisible: true },
  { $id: 'sk_java', name: 'Java', iconKey: 'java', categorySlug: 'programming-languages', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 2, isVisible: true },
  { $id: 'sk_py', name: 'Python', iconKey: 'python', categorySlug: 'programming-languages', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 3, isVisible: true },
  { $id: 'sk_react', name: 'React.js', iconKey: 'react', categorySlug: 'frontend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 4, isVisible: true },
  { $id: 'sk_vite', name: 'Vite', iconKey: 'vite', categorySlug: 'frontend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 5, isVisible: true },
  { $id: 'sk_tw', name: 'Tailwind CSS', iconKey: 'tailwindcss', categorySlug: 'frontend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 6, isVisible: true },
  { $id: 'sk_gsap', name: 'GSAP', iconKey: 'gsap', categorySlug: 'frontend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 7, isVisible: true },
  { $id: 'sk_html', name: 'HTML5', iconKey: 'html5', categorySlug: 'frontend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 8, isVisible: true },
  { $id: 'sk_css', name: 'CSS3', iconKey: 'css3', categorySlug: 'frontend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 9, isVisible: true },
  { $id: 'sk_node', name: 'Node.js', iconKey: 'nodejs', categorySlug: 'backend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 10, isVisible: true },
  { $id: 'sk_exp', name: 'Express.js', iconKey: 'express', categorySlug: 'backend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 11, isVisible: true },
  { $id: 'sk_appwrite', name: 'Appwrite', iconKey: 'appwrite', categorySlug: 'backend-development', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 12, isVisible: true },
  { $id: 'sk_mongo', name: 'MongoDB', iconKey: 'mongodb', categorySlug: 'database-management', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 13, isVisible: true },
  { $id: 'sk_pg', name: 'PostgreSQL', iconKey: 'postgresql', categorySlug: 'database-management', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 14, isVisible: true },
  { $id: 'sk_mysql', name: 'MySQL', iconKey: 'mysql', categorySlug: 'database-management', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 15, isVisible: true },
  { $id: 'sk_figma', name: 'Figma', iconKey: 'figma', categorySlug: 'ui-ux-design', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 16, isVisible: true },
  { $id: 'sk_git', name: 'Git', iconKey: 'git', categorySlug: 'tools-and-platforms', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 17, isVisible: true },
  { $id: 'sk_gh', name: 'GitHub', iconKey: 'github', categorySlug: 'tools-and-platforms', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 18, isVisible: true },
  { $id: 'sk_pm', name: 'Postman', iconKey: 'postman', categorySlug: 'tools-and-platforms', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 19, isVisible: true },
  { $id: 'sk_vsc', name: 'VS Code', iconKey: 'vscode', categorySlug: 'tools-and-platforms', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 20, isVisible: true },
  { $id: 'sk_rest', name: 'REST API Design', iconKey: 'restapi', categorySlug: 'development-practices', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 21, isVisible: true },
  { $id: 'sk_agile', name: 'Agile & Clean Architecture', iconKey: 'architecture', categorySlug: 'development-practices', proficiencyLabel: '', yearsOfExperience: null, displayOrder: 22, isVisible: true },
];

export const SAMPLE_PROJECTS = [
  {
    $id: 'proj_luman_ai',
    title: 'Luman AI',
    slug: 'luman-ai-learning-management-system',
    shortDescription:
      'AI-driven Learning Management System designed to personalize study paths, organize course material, and streamline learner progress tracking.',
    fullDescription:
      'Luman AI is an AI-driven Learning Management System built to connect structured coursework with interactive AI study assistance, helping students and instructors manage courses, modules, and progress seamlessly.',
    thumbnailFileId: '',
    thumbnailUrl: createDocumentedPlaceholderSvg({
      title: 'Luman AI',
      subtitle: 'AI-Driven Learning Management System',
      badge: 'AI & EDTECH',
    }),
    screenshotFileIds: [],
    screenshotUrls: [],
    technologies: ['React.js', 'Tailwind CSS', 'Node.js', 'Appwrite', 'REST API'],
    category: 'AI & EdTech',
    projectType: 'Group',
    responsibilities: [
      'Designed modular frontend dashboard views and responsive course workflows',
      'Integrated backend persistence, user authentication, and role-based access',
      'Collaborated on API schemas and state management structure',
    ],
    keyFeatures: [
      'Structured course and module organization for students and instructors',
      'AI-assisted learning support workflow and interactive progress views',
      'Role-based access controls separating learner and educator capabilities',
    ],
    technicalChallenges:
      'Keeping course navigation responsive while synchronizing asynchronous data across modules and maintaining clean permission boundaries.',
    solutionsImplemented:
      'Structured normalized database collections with clear ownership rules and modular UI state hooks for predictable loading and error handling.',
    githubUrl: 'https://github.com/mmjisthi22/LUMEN-AI',
    liveDemoUrl: '',
    completionDate: '2026-01',
    isFeatured: true,
    isPublished: true,
    displayPriority: 1,
    seoTitle: 'Luman AI — AI-Driven Learning Management System | MJ Portfolio',
    seoDescription:
      'Case study of Luman AI, an AI-driven Learning Management System showcasing full-stack software engineering architecture.',
    isSample: true,
  },
  {
    $id: 'proj_hirehive',
    title: 'HireHive',
    slug: 'hirehive-ai-job-seeking-application',
    shortDescription:
      'AI-based job-seeking application built to help candidates discover relevant roles, organize applications, and refine career readiness.',
    fullDescription:
      'HireHive is an AI-based job-seeking application focused on connecting candidates with structured role discovery, multi-criteria filtering, and streamlined application tracking.',
    thumbnailFileId: '',
    thumbnailUrl: createDocumentedPlaceholderSvg({
      title: 'HireHive',
      subtitle: 'AI-Based Job-Seeking Application',
      badge: 'AI & CAREER TECH',
    }),
    screenshotFileIds: [],
    screenshotUrls: [],
    technologies: ['React.js', 'JavaScript', 'Node.js', 'MongoDB', 'Tailwind CSS'],
    category: 'AI & Career Tech',
    projectType: 'Group',
    responsibilities: [
      'Built candidate search, filtering, and role detail interfaces',
      'Implemented structured form validation and application tracking flows',
      'Coordinated frontend-backend API integration with team members',
    ],
    keyFeatures: [
      'Searchable and filterable job listing interface',
      'Candidate profile management and structured application pipeline',
      'AI-assisted resume/role matching workflow architecture',
    ],
    technicalChallenges:
      'Designing fast multi-criteria filtering while keeping form validation strict and user feedback clear across mobile and desktop viewports.',
    solutionsImplemented:
      'Applied schema-based form validation, debounced query filtering, and reusable card and modal patterns.',
    githubUrl: '',
    liveDemoUrl: '',
    completionDate: '2025-11',
    isFeatured: true,
    isPublished: true,
    displayPriority: 2,
    seoTitle: 'HireHive — AI-Based Job-Seeking Application | MJ Portfolio',
    seoDescription:
      'Explore HireHive, an AI-based job-seeking application designed with modern React and full-stack software engineering practices.',
    isSample: true,
  },
  {
    $id: 'proj_zore',
    title: 'ZORE',
    slug: 'zore-library-management-system',
    shortDescription:
      'Library Management System providing catalog administration, borrowing workflows, member records, and inventory tracking.',
    fullDescription:
      'ZORE is a Library Management System developed to organize book catalogs, streamline issue and return transactions, and simplify administrative record keeping with reliable relational integrity.',
    thumbnailFileId: '',
    thumbnailUrl: createDocumentedPlaceholderSvg({
      title: 'ZORE',
      subtitle: 'Library Management System',
      badge: 'MANAGEMENT SYSTEMS',
    }),
    screenshotFileIds: [],
    screenshotUrls: [],
    technologies: ['Java', 'MySQL', 'HTML5', 'CSS3', 'JavaScript'],
    category: 'Management Systems',
    projectType: 'Individual',
    responsibilities: [
      'Designed relational database schema for catalog, members, and loan records',
      'Implemented book cataloging, borrowing, return tracking, and search features',
      'Built administrative reporting and overdue record validation',
    ],
    keyFeatures: [
      'Full CRUD catalog management with search and availability status',
      'Member registration and borrowing/return ledger tracking',
      'Structured relational integrity for inventory consistency',
    ],
    technicalChallenges:
      'Preventing inconsistent inventory states during concurrent borrow and return updates.',
    solutionsImplemented:
      'Used normalized relational constraints and transactional status updates tied to loan history records.',
    githubUrl: '',
    liveDemoUrl: '',
    completionDate: '2025-08',
    isFeatured: true,
    isPublished: true,
    displayPriority: 3,
    seoTitle: 'ZORE — Library Management System | MJ Portfolio',
    seoDescription:
      'Case study of ZORE, a full-featured Library Management System for catalog organization and member borrowing workflows.',
    isSample: true,
  },
  {
    $id: 'proj_auth_system',
    title: 'Authentication System',
    slug: 'secure-authentication-system',
    shortDescription:
      'Secure authentication and session management module implementing validation, protected routes, and role-based access controls.',
    fullDescription:
      'A dedicated Authentication System focused on OWASP-aligned session security, strict input validation, password recovery workflows, and server-enforced protected routes.',
    thumbnailFileId: '',
    thumbnailUrl: createDocumentedPlaceholderSvg({
      title: 'Authentication System',
      subtitle: 'Session Security & Access Control',
      badge: 'SECURITY & BACKEND',
    }),
    screenshotFileIds: [],
    screenshotUrls: [],
    technologies: ['Node.js', 'Express.js', 'React.js', 'Appwrite', 'PostgreSQL'],
    category: 'Security & Backend',
    projectType: 'Individual',
    responsibilities: [
      'Architected sign-in, session verification, logout, and password recovery flows',
      'Enforced server-side input validation and least-privilege role authorization',
      'Implemented safe error messaging and rate-limited authentication endpoints',
    ],
    keyFeatures: [
      'Server-enforced session validation and protected administrative routes',
      'Strict schema validation and sanitized error handling',
      'Role-based permission checks decoupled from client-side UI toggles',
    ],
    technicalChallenges:
      'Ensuring client route guards never act as the sole security boundary while keeping UX smooth during session checks and expiry.',
    solutionsImplemented:
      'Paired server-side session verification and permission enforcement with clean loading states and automatic redirect handling.',
    githubUrl: 'https://github.com/mmjisthi22/AUTHENTICATION-SYSTEM',
    liveDemoUrl: '',
    completionDate: '2025-05',
    isFeatured: true,
    isPublished: true,
    displayPriority: 4,
    seoTitle: 'Authentication System — Security & Access Control | MJ Portfolio',
    seoDescription:
      'Overview of a secure Authentication System implementing server-side authorization, validation, and session lifecycle management.',
    isSample: true,
  },
];

export const SAMPLE_EXPERIENCE = [
  {
    $id: 'exp_sample_1',
    organization: 'Academic & Collaborative Software Teams',
    jobTitle: 'Full-Stack Developer — Project Contributor',
    employmentType: 'Project-Based / Academic',
    location: 'Sri Lanka',
    startDate: '2024-01',
    endDate: '',
    isCurrent: true,
    responsibilities: [
      'Architected React and Node.js modules for collaborative university software engineering projects.',
      'Designed relational and document schemas, REST endpoints, and responsive user interfaces.',
      'Collaborated across feature branches with structured code reviews and issue tracking.',
    ],
    technologies: ['React.js', 'Node.js', 'Tailwind CSS', 'Appwrite', 'Git'],
    displayOrder: 1,
    isPublished: true,
    isSample: true,
  },
  {
    $id: 'exp_sample_2',
    organization: 'Independent Software Development',
    jobTitle: 'Frontend & UI/UX Engineering Builder',
    employmentType: 'Self-Directed',
    location: 'Remote',
    startDate: '2023-06',
    endDate: '2024-12',
    isCurrent: false,
    responsibilities: [
      'Built responsive web interfaces, interactive motion prototypes, and reusable component systems.',
      'Practiced accessible semantic HTML, validation standards, and Git-based version control.',
    ],
    technologies: ['JavaScript', 'HTML5', 'CSS3', 'Figma', 'GSAP'],
    displayOrder: 2,
    isPublished: true,
    isSample: true,
  },
];

export const SAMPLE_EDUCATION = [
  {
    $id: 'edu_sample_1',
    institution: 'Software Engineering Degree Programme',
    degree: 'B.Sc. (Hons) in Software Engineering',
    studyPeriod: 'Undergraduate — Ongoing',
    relevantSubjects: [
      'Data Structures & Algorithms',
      'Object-Oriented Programming',
      'Database Management Systems',
      'Web Application Engineering',
      'Software Architecture & Design',
      'Information Security Fundamentals',
    ],
    achievements: [],
    description:
      'Undergraduate Software Engineering curriculum emphasizing software design principles, full-stack web engineering, database systems, and collaborative project delivery.',
    displayOrder: 1,
    isPublished: true,
    isSample: true,
  },
];

export const SAMPLE_CERTIFICATIONS = [
  {
    $id: 'cert_sample_1',
    title: 'Software Engineering & Technical Foundations',
    issuer: 'Verified Coursework',
    category: 'Certification',
    issueDate: '2025-09',
    credentialId: '',
    verificationUrl: '',
    imageFileId: '',
    imageUrl: createDocumentedPlaceholderSvg({
      title: 'Certification',
      subtitle: 'Technical Coursework & Credentials',
      badge: 'CERTIFICATION',
    }),
    description:
      'Verified technical coursework and practical assessments covering modern programming, databases, and software engineering principles.',
    displayOrder: 1,
    isPublished: true,
    isSample: true,
  },
];

export const SAMPLE_BLOG_CATEGORIES = [
  { $id: 'bcat_eng', name: 'Software Engineering', slug: 'software-engineering' },
  { $id: 'bcat_fe', name: 'Frontend & Motion', slug: 'frontend-motion' },
  { $id: 'bcat_sec', name: 'Backend & Security', slug: 'backend-security' },
];

export const SAMPLE_BLOG_POSTS = [
  {
    $id: 'post_sample_1',
    title: 'Designing a Database-Driven Portfolio with React, GSAP, and Appwrite',
    slug: 'designing-database-driven-portfolio-react-gsap-appwrite',
    excerpt:
      'How separating dynamic content management, strict server-side security boundaries, and clean GSAP motion lifecycle produces a maintainable developer platform.',
    content: `
      <h2>Why Treat a Personal Portfolio Like a Real Application?</h2>
      <p>Building a portfolio as a database-driven web application rather than a static template demonstrates practical full-stack engineering—from schema design and role-based permissions to responsive layouts and smooth page transitions.</p>
      <h3>1. Clean Architecture &amp; Dynamic Data</h3>
      <p>Instead of hardcoding project arrays inside JSX files, structuring Appwrite collections with explicit read/write permissions keeps public visitors restricted to published content while giving the site owner structured content management.</p>
      <h3>2. Responsible GSAP Motion</h3>
      <p>Always scope GSAP animations with <code>gsap.context()</code> inside React effects, revert on unmount, and honor <code>prefers-reduced-motion</code> so visual polish never harms accessibility or route transitions.</p>
      <blockquote>Good engineering balances aesthetics, performance, accessibility, and verifiable security.</blockquote>
    `,
    categorySlug: 'software-engineering',
    tags: ['React', 'Appwrite', 'GSAP', 'Architecture'],
    featuredImageFileId: '',
    featuredImageUrl: createDocumentedPlaceholderSvg({
      title: 'Engineering Notes',
      subtitle: 'React, GSAP & Appwrite Architecture',
      badge: 'ARTICLE',
    }),
    readingTimeMinutes: 4,
    publishedAt: '2026-01-15',
    isPublished: true,
    seoTitle: 'Designing a Database-Driven Portfolio with React, GSAP, and Appwrite',
    seoDescription:
      'Architecture notes on building a dynamic developer portfolio with React, Vite, GSAP ScrollTrigger, and Appwrite.',
    isSample: true,
  },
];

export const SAMPLE_SOCIAL_LINKS = [
  { $id: 'soc_github', platform: 'GitHub', label: 'GitHub', url: 'https://github.com/mmjisthi22', iconKey: 'github', displayOrder: 1, isVisible: true },
  { $id: 'soc_linkedin', platform: 'LinkedIn', label: 'LinkedIn', url: 'https://www.linkedin.com/in/jisthi-sshmm-058384370/', iconKey: 'linkedin', displayOrder: 2, isVisible: true },
];

export const SAMPLE_SITE_SETTINGS = {
  $id: 'global_settings',
  siteName: 'MJ Portfolio',
  siteTagline: 'Software Engineering Undergraduate & Full-Stack Developer',
  enableBlog: true,
  showAboutSection: true,
  showSkillsSection: true,
  showProjectsSection: true,
  showExperienceSection: true,
  showEducationSection: true,
  showCertificationsSection: true,
  showContactSection: true,
  enableCustomCursor: true,
  contactNotificationEmail: '',
  footerNote: 'Crafted with React, GSAP, and Appwrite.',
  isSample: true,
};

export const SAMPLE_SEO_METADATA = [
  {
    $id: 'seo_default',
    pageKey: 'default',
    siteTitle: 'MJ — Software Engineering Portfolio',
    metaDescription:
      'Personal developer portfolio of MJ, a Software Engineering undergraduate building full-stack web applications, AI-powered platforms, and refined digital experiences.',
    keywords: 'Software Engineer, Full-Stack Developer, React, Appwrite, GSAP, Developer Portfolio',
    canonicalDomain: 'https://yourdomain.com',
    ogImageFileId: '',
    ogImageUrl: '/images/og-cover.png',
    twitterHandle: '',
  },
  {
    $id: 'seo_home',
    pageKey: 'home',
    siteTitle: 'MJ — Software Engineering Portfolio & Projects',
    metaDescription:
      'Explore software engineering projects including Luman AI, HireHive, ZORE, and Authentication System, alongside technical skills, experience, and contact details.',
    keywords: 'MJ Portfolio, Software Engineering Undergraduate, Full-Stack Projects',
    canonicalDomain: 'https://yourdomain.com',
    ogImageFileId: '',
    ogImageUrl: '/images/og-cover.png',
    twitterHandle: '',
  },
  {
    $id: 'seo_about',
    pageKey: 'about',
    siteTitle: 'About MJ — Background, Skills & Engineering Approach',
    metaDescription:
      'Learn about MJ’s Software Engineering background, technical focus areas, education, certifications, and problem-solving philosophy.',
    keywords: 'About MJ, Software Engineering Student, Education, Certifications',
    canonicalDomain: 'https://yourdomain.com',
    ogImageFileId: '',
    ogImageUrl: '/images/og-cover.png',
    twitterHandle: '',
  },
  {
    $id: 'seo_projects',
    pageKey: 'projects',
    siteTitle: 'Projects — Software Engineering Showcase | MJ',
    metaDescription:
      'Browse featured full-stack, AI, and security software engineering projects with architecture notes, tech stacks, and GitHub repositories.',
    keywords: 'Software Projects, Luman AI, HireHive, ZORE, React Projects',
    canonicalDomain: 'https://yourdomain.com',
    ogImageFileId: '',
    ogImageUrl: '/images/og-cover.png',
    twitterHandle: '',
  },
  {
    $id: 'seo_blog',
    pageKey: 'blog',
    siteTitle: 'Technical Articles & Engineering Notes | MJ',
    metaDescription:
      'Read technical articles on full-stack development, web security, database modeling, and GSAP frontend engineering.',
    keywords: 'Software Engineering Blog, React Articles, Appwrite Guides',
    canonicalDomain: 'https://yourdomain.com',
    ogImageFileId: '',
    ogImageUrl: '/images/og-cover.png',
    twitterHandle: '',
  },
  {
    $id: 'seo_contact',
    pageKey: 'contact',
    siteTitle: 'Contact MJ — Internships, Projects & Collaborations',
    metaDescription:
      'Get in touch with MJ for software engineering internships, collaborative builds, or technical opportunities.',
    keywords: 'Contact Software Engineer, Hire Developer Intern',
    canonicalDomain: 'https://yourdomain.com',
    ogImageFileId: '',
    ogImageUrl: '/images/og-cover.png',
    twitterHandle: '',
  },
];

