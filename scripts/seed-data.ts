/**
 * Editable development content. Everything here can be changed or removed in
 * the admin dashboard. It deliberately contains no client names, testimonials,
 * statistics, years of experience, contact details or real employee identities.
 */

export const aboutSeed = {
  pageTitle: 'About KickSpark Technologies',
  subtitle: 'A software development and IT solutions company that turns ideas into dependable digital products.',
  description:
    'KickSpark Technologies designs, builds and maintains software for organisations that want technology to work for them rather than against them.\n\n' +
    'We combine product thinking, thoughtful design and solid engineering to deliver websites, applications and cloud solutions that are fast, secure and easy to evolve. Every engagement starts with understanding the problem before choosing the technology.',
  mission:
    'To help organisations of every size turn great ideas into reliable, well-crafted software through clear communication, modern engineering and long-term partnership.',
  vision:
    'To be the technology partner people trust to spark new ideas and kickstart meaningful innovation.',
  coreValues: [
    { title: 'Clarity first', description: 'We explain trade-offs in plain language so every decision is an informed one.' },
    { title: 'Craft and quality', description: 'Clean architecture, tested code and accessible interfaces are part of the job, not extras.' },
    { title: 'Ownership', description: 'We treat your product as if it were our own, from the first sketch to long-term support.' },
    { title: 'Continuous learning', description: 'We keep up with evolving tools and practices and adopt them only when they add real value.' },
  ],
  homeIntro:
    'KickSpark Technologies is a software development and IT solutions company. We partner with businesses to plan, design, build and support digital products, from marketing websites and mobile apps to cloud platforms and intelligent automation.',
  seo: {
    title: 'About Us | KickSpark Technologies',
    description: 'Learn about KickSpark Technologies, our mission, vision and the values that guide how we build software.',
  },
};

interface ServiceSeed {
  title: string;
  slug: string;
  icon: string;
  shortDescription: string;
  fullDescription: string;
  features: string[];
  benefits: string[];
  isFeatured: boolean;
}

export const serviceSeeds: ServiceSeed[] = [
  {
    title: 'Custom Software Development',
    slug: 'custom-software-development',
    icon: 'code',
    shortDescription: 'Tailor-made software built around your workflows, data and growth plans rather than off-the-shelf compromises.',
    fullDescription:
      '<p>Off-the-shelf tools rarely fit unique business processes. We design and build custom software that reflects how your organisation actually works, integrates with the systems you already use and scales as you grow.</p><h2>How we work</h2><p>We start with discovery workshops to map requirements, then deliver in short iterations so you can see progress and give feedback early.</p>',
    features: ['Requirements discovery and technical planning', 'Web-based business applications', 'API design and third-party integrations', 'Automated testing and code reviews'],
    benefits: ['Software that fits your processes', 'Full ownership of your codebase', 'Architecture designed to evolve'],
    isFeatured: true,
  },
  {
    title: 'Website Development',
    slug: 'website-development',
    icon: 'globe',
    shortDescription: 'Fast, accessible and search-friendly websites that represent your brand and are easy for your team to update.',
    fullDescription:
      '<p>Your website is often the first impression people have of your organisation. We build responsive, performant websites with clean code, strong accessibility and a content management experience your team will enjoy using.</p>',
    features: ['Responsive, mobile-first design', 'Content management integration', 'Technical SEO foundations', 'Performance and accessibility optimisation'],
    benefits: ['Faster load times', 'Easier content updates', 'Better discoverability in search engines'],
    isFeatured: true,
  },
  {
    title: 'Mobile App Development',
    slug: 'mobile-app-development',
    icon: 'smartphone',
    shortDescription: 'Cross-platform and native mobile apps with intuitive experiences and reliable back-end services.',
    fullDescription:
      '<p>We help you plan, design and ship mobile applications for iOS and Android. Depending on your goals, we recommend a cross-platform or native approach and explain the trade-offs clearly.</p>',
    features: ['iOS and Android applications', 'Cross-platform development', 'Offline support and push notifications', 'App store release support'],
    benefits: ['Reach customers on the devices they use most', 'Consistent experience across platforms', 'Maintainable shared codebase where appropriate'],
    isFeatured: true,
  },
  {
    title: 'UI/UX Design',
    slug: 'ui-ux-design',
    icon: 'palette',
    shortDescription: 'Research-led interface and experience design that makes products intuitive, accessible and enjoyable to use.',
    fullDescription:
      '<p>Good design reduces friction for users and support costs for you. We combine user research, information architecture and visual design to create interfaces that are easy to understand and pleasant to use.</p>',
    features: ['User research and journey mapping', 'Wireframes and interactive prototypes', 'Design systems and component libraries', 'Accessibility reviews'],
    benefits: ['Validated ideas before development starts', 'Consistent visual language', 'Inclusive experiences for all users'],
    isFeatured: true,
  },
  {
    title: 'Cloud Solutions',
    slug: 'cloud-solutions',
    icon: 'cloud',
    shortDescription: 'Cloud architecture, migration and DevOps practices that make your systems reliable, secure and cost-aware.',
    fullDescription:
      '<p>We help you design cloud infrastructure that matches your workload, migrate existing systems with minimal disruption and introduce automation that makes deployments routine rather than risky.</p>',
    features: ['Cloud architecture design', 'Migration planning and execution', 'CI/CD pipelines and infrastructure as code', 'Monitoring and cost optimisation'],
    benefits: ['Improved reliability and scalability', 'Repeatable, automated deployments', 'Better visibility of running costs'],
    isFeatured: true,
  },
  {
    title: 'AI and Automation',
    slug: 'ai-and-automation',
    icon: 'bot',
    shortDescription: 'Practical automation and AI features that remove repetitive work and help teams make better decisions.',
    fullDescription:
      '<p>We identify processes where automation or AI can genuinely help, then build focused solutions such as workflow automation, document processing and intelligent assistants, with appropriate safeguards and human oversight.</p>',
    features: ['Process analysis and opportunity mapping', 'Workflow and integration automation', 'AI-assisted features in existing products', 'Responsible AI practices'],
    benefits: ['Less time spent on repetitive tasks', 'Fewer manual errors', 'Faster access to useful information'],
    isFeatured: true,
  },
  {
    title: 'IT Consulting',
    slug: 'it-consulting',
    icon: 'lightbulb',
    shortDescription: 'Independent technical advice to help you choose the right technology, plan roadmaps and reduce risk.',
    fullDescription:
      '<p>Whether you are starting a new product or modernising an existing system, we provide technical guidance on architecture, technology choices, security and delivery practices.</p>',
    features: ['Technology and architecture reviews', 'Product and technical roadmaps', 'Security and quality assessments', 'Team process improvement'],
    benefits: ['Confident technology decisions', 'Reduced delivery risk', 'A clear plan for the road ahead'],
    isFeatured: false,
  },
  {
    title: 'Software Maintenance and Support',
    slug: 'software-maintenance-and-support',
    icon: 'wrench',
    shortDescription: 'Ongoing maintenance, updates and support that keep your software secure, stable and up to date.',
    fullDescription:
      '<p>Software needs care after launch. We provide proactive maintenance including dependency updates, security patches, performance tuning and incremental improvements, with clear communication throughout.</p>',
    features: ['Bug fixes and incident response', 'Dependency and security updates', 'Performance monitoring and tuning', 'Incremental feature enhancements'],
    benefits: ['Reduced downtime', 'Up-to-date and secure software', 'Predictable ongoing improvements'],
    isFeatured: false,
  },
];

export const categorySeeds = [
  { name: 'Engineering', slug: 'engineering', description: 'Software architecture, development practices and tooling.' },
  { name: 'Design', slug: 'design', description: 'User experience, interface design and accessibility.' },
  { name: 'Cloud & DevOps', slug: 'cloud-devops', description: 'Infrastructure, deployment and operations.' },
];

export const postSeeds = [
  {
    title: 'How to Choose the Right Tech Stack for Your Next Project',
    slug: 'how-to-choose-the-right-tech-stack',
    category: 'engineering',
    tags: ['architecture', 'planning', 'web development'],
    excerpt: 'A practical framework for choosing technologies based on your goals, team and long-term maintenance rather than trends.',
    status: 'published' as const,
    isFeatured: true,
    content:
      '<p>Choosing a technology stack is one of the earliest and most consequential decisions in a software project. The right choice depends far more on your context than on what is currently popular.</p>' +
      '<h2>Start with the problem</h2><p>Before comparing frameworks, write down what the product must do, who will use it and how it is expected to grow. Performance, compliance and integration requirements often narrow the options quickly.</p>' +
      '<h2>Consider your team</h2><p>A familiar, well-supported stack usually beats a theoretically superior one that nobody on the team knows. Hiring and onboarding costs matter.</p>' +
      '<h2>Think about maintenance</h2><ul><li>Is the ecosystem actively maintained?</li><li>Are security updates released regularly?</li><li>Is documentation clear and complete?</li></ul>' +
      '<h2>Prototype the risky parts</h2><p>If one requirement is uncertain, build a small spike to validate it before committing.</p>' +
      '<pre><code class="language-bash">npm create vite@latest my-spike -- --template react-ts</code></pre>' +
      '<p>A deliberate, documented decision will save time and money over the life of your product.</p>',
  },
  {
    title: 'Why UX Research Pays Off Before You Write Code',
    slug: 'why-ux-research-pays-off',
    category: 'design',
    tags: ['ux', 'research', 'product'],
    excerpt: 'Validating ideas with real users early is one of the most effective ways to reduce rework and build products people want.',
    status: 'published' as const,
    isFeatured: false,
    content:
      '<p>Changing a design in a prototype takes minutes. Changing the same behaviour after it has been built, tested and released can take weeks. That is why lightweight UX research early in a project is such good value.</p>' +
      '<h2>Simple methods that work</h2><ol><li><strong>Stakeholder interviews</strong> to align on goals.</li><li><strong>User interviews</strong> to understand real needs and language.</li><li><strong>Prototype testing</strong> to observe where people get stuck.</li></ol>' +
      '<h2>Accessibility from day one</h2><p>Considering colour contrast, keyboard navigation and screen reader support during design is far easier than retrofitting it later.</p>' +
      '<blockquote>Research does not slow projects down; it stops them heading confidently in the wrong direction.</blockquote>',
  },
  {
    title: 'A Practical Introduction to CI/CD',
    slug: 'practical-introduction-to-ci-cd',
    category: 'cloud-devops',
    tags: ['devops', 'automation', 'deployment'],
    excerpt: 'Continuous integration and delivery make releases routine. Here is how to introduce them step by step.',
    status: 'published' as const,
    isFeatured: false,
    content:
      '<p>Continuous integration (CI) and continuous delivery (CD) are practices that automate how code is tested and released. Together they make deployments smaller, safer and more frequent.</p>' +
      '<h2>Begin with continuous integration</h2><p>Run your build, linting and tests automatically for every pull request. A failing check should block merging.</p>' +
      '<h2>Automate delivery</h2><p>Once main is always green, automate deployment to a staging environment, then promote to production with a single, auditable step.</p>' +
      '<table><thead><tr><th>Stage</th><th>Typical checks</th></tr></thead><tbody><tr><td>Build</td><td>Compile, type-check, bundle</td></tr><tr><td>Test</td><td>Unit and integration tests</td></tr><tr><td>Deploy</td><td>Migrations, health checks, rollback plan</td></tr></tbody></table>' +
      '<p>Start small, measure what slows you down and improve the pipeline iteratively.</p>',
  },
  {
    title: 'Planning a Website Redesign (Draft)',
    slug: 'planning-a-website-redesign',
    category: 'design',
    tags: ['web development', 'planning'],
    excerpt: 'An unpublished draft used to demonstrate that drafts never appear on the public website.',
    status: 'draft' as const,
    isFeatured: false,
    content: '<p>This draft is visible only in the admin dashboard. Edit and publish it when ready.</p>',
  },
];

export const faqSeeds = [
  { category: 'General', question: 'What services does KickSpark Technologies offer?', answer: 'We provide custom software development, website development, mobile app development, UI/UX design, cloud solutions, AI and automation, IT consulting, and ongoing software maintenance and support.' },
  { category: 'General', question: 'Do you work with startups as well as established businesses?', answer: 'Yes. We tailor our approach to the stage and needs of each organisation, whether you are validating a new idea or modernising an existing system.' },
  { category: 'Process', question: 'How does a typical project start?', answer: 'Every project begins with a discovery conversation to understand your goals, users and constraints. We then propose a scope, approach and plan before any development begins.' },
  { category: 'Process', question: 'How do you keep clients informed during a project?', answer: 'We work in short iterations with regular demos and progress updates, so you can review work early and give feedback throughout.' },
  { category: 'Pricing', question: 'How much does a project cost?', answer: 'Every project is different, so we provide an estimate after understanding your requirements. Contact us with a short description of your project and we will follow up to discuss it.' },
  { category: 'Support', question: 'Do you provide support after launch?', answer: 'Yes. We offer maintenance and support to keep your software secure, up to date and performing well after it goes live.' },
  { category: 'Support', question: 'Will I own the source code?', answer: 'Ownership terms are agreed in writing before work starts. Our standard approach is that clients own the custom code we build for them.' },
];

export const teamPlaceholderSeeds = [
  { fullName: 'Team Member (Placeholder)', designation: 'Role to be confirmed', bio: 'Development placeholder. Replace this profile in the admin dashboard before going live.' },
  { fullName: 'Team Member (Placeholder)', designation: 'Role to be confirmed', bio: 'Development placeholder. Replace this profile in the admin dashboard before going live.' },
  { fullName: 'Team Member (Placeholder)', designation: 'Role to be confirmed', bio: 'Development placeholder. Replace this profile in the admin dashboard before going live.' },
];
