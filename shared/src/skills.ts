export interface SkillEntry {
  canonical: string;
  category: 'frontend' | 'backend' | 'database' | 'cloud' | 'ai_data' | 'testing' | 'mobile' | 'design' | 'soft' | 'tools';
  aliases: string[];
}

export const SKILL_TAXONOMY: SkillEntry[] = [
  // Frontend
  { canonical: 'JavaScript', category: 'frontend', aliases: ['javascript', 'js', 'es6', 'ecmascript'] },
  { canonical: 'TypeScript', category: 'frontend', aliases: ['typescript', 'ts'] },
  { canonical: 'React', category: 'frontend', aliases: ['react', 'react.js', 'reactjs'] },
  { canonical: 'Next.js', category: 'frontend', aliases: ['next.js', 'nextjs'] },
  { canonical: 'Vue.js', category: 'frontend', aliases: ['vue', 'vue.js', 'vuejs'] },
  { canonical: 'Angular', category: 'frontend', aliases: ['angular', 'angularjs'] },
  { canonical: 'HTML', category: 'frontend', aliases: ['html', 'html5'] },
  { canonical: 'CSS', category: 'frontend', aliases: ['css', 'css3', 'scss', 'sass'] },
  { canonical: 'Tailwind CSS', category: 'frontend', aliases: ['tailwind', 'tailwind css', 'tailwindcss'] },
  { canonical: 'Redux', category: 'frontend', aliases: ['redux', 'redux toolkit', 'rtk'] },
  { canonical: 'Vite', category: 'frontend', aliases: ['vite'] },
  { canonical: 'Webpack', category: 'frontend', aliases: ['webpack'] },
  { canonical: 'GraphQL', category: 'frontend', aliases: ['graphql', 'apollo'] },
  { canonical: 'Material UI', category: 'frontend', aliases: ['material ui', 'mui'] },
  { canonical: 'shadcn/ui', category: 'frontend', aliases: ['shadcn/ui', 'shadcn'] },
  { canonical: 'Accessibility', category: 'frontend', aliases: ['accessibility', 'a11y', 'wcag'] },
  { canonical: 'Responsive Design', category: 'frontend', aliases: ['responsive design', 'mobile-first'] },

  // Backend
  { canonical: 'Node.js', category: 'backend', aliases: ['node.js', 'nodejs', 'node'] },
  { canonical: 'Express.js', category: 'backend', aliases: ['express', 'express.js', 'expressjs'] },
  { canonical: 'NestJS', category: 'backend', aliases: ['nestjs', 'nest.js'] },
  { canonical: 'Python', category: 'backend', aliases: ['python', 'python3'] },
  { canonical: 'Django', category: 'backend', aliases: ['django'] },
  { canonical: 'FastAPI', category: 'backend', aliases: ['fastapi', 'fast api'] },
  { canonical: 'Flask', category: 'backend', aliases: ['flask'] },
  { canonical: 'Java', category: 'backend', aliases: ['java'] },
  { canonical: 'Spring Boot', category: 'backend', aliases: ['spring boot', 'spring'] },
  { canonical: 'Go', category: 'backend', aliases: ['golang'] },
  { canonical: 'C#', category: 'backend', aliases: ['c#', 'csharp', '.net', 'asp.net'] },
  { canonical: 'PHP', category: 'backend', aliases: ['php', 'laravel'] },
  { canonical: 'REST API', category: 'backend', aliases: ['rest api', 'restful', 'rest apis', 'restful apis'] },
  { canonical: 'Microservices', category: 'backend', aliases: ['microservices', 'micro-services'] },
  { canonical: 'WebSockets', category: 'backend', aliases: ['websockets', 'websocket', 'socket.io'] },
  { canonical: 'JWT', category: 'backend', aliases: ['jwt', 'json web token', 'json web tokens'] },
  { canonical: 'OAuth', category: 'backend', aliases: ['oauth', 'oauth2', 'oidc'] },
  { canonical: 'Zod', category: 'backend', aliases: ['zod'] },

  // Databases
  { canonical: 'MongoDB', category: 'database', aliases: ['mongodb', 'mongo', 'mongoose'] },
  { canonical: 'PostgreSQL', category: 'database', aliases: ['postgresql', 'postgres', 'psql'] },
  { canonical: 'MySQL', category: 'database', aliases: ['mysql'] },
  { canonical: 'SQL', category: 'database', aliases: ['sql', 'tsql', 'pl/sql'] },
  { canonical: 'Redis', category: 'database', aliases: ['redis'] },
  { canonical: 'Firebase', category: 'database', aliases: ['firebase', 'firestore'] },
  { canonical: 'Supabase', category: 'database', aliases: ['supabase'] },
  { canonical: 'Prisma', category: 'database', aliases: ['prisma'] },
  { canonical: 'Elasticsearch', category: 'database', aliases: ['elasticsearch', 'elastic'] },

  // Cloud & DevOps
  { canonical: 'AWS', category: 'cloud', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'] },
  { canonical: 'Google Cloud', category: 'cloud', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
  { canonical: 'Azure', category: 'cloud', aliases: ['azure', 'microsoft azure'] },
  { canonical: 'Docker', category: 'cloud', aliases: ['docker', 'containerization', 'containers'] },
  { canonical: 'Kubernetes', category: 'cloud', aliases: ['kubernetes', 'k8s'] },
  { canonical: 'CI/CD', category: 'cloud', aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci'] },
  { canonical: 'Terraform', category: 'cloud', aliases: ['terraform', 'iac'] },
  { canonical: 'Linux', category: 'cloud', aliases: ['linux', 'ubuntu', 'bash', 'shell scripting'] },
  { canonical: 'Nginx', category: 'cloud', aliases: ['nginx'] },
  { canonical: 'Vercel', category: 'cloud', aliases: ['vercel'] },

  // AI & Data
  { canonical: 'Machine Learning', category: 'ai_data', aliases: ['machine learning', 'ml'] },
  { canonical: 'Deep Learning', category: 'ai_data', aliases: ['deep learning', 'neural networks'] },
  { canonical: 'NLP', category: 'ai_data', aliases: ['nlp', 'natural language processing'] },
  { canonical: 'LLMs', category: 'ai_data', aliases: ['llm', 'llms', 'large language models', 'openai', 'gemini api', 'langchain', 'rag'] },
  { canonical: 'PyTorch', category: 'ai_data', aliases: ['pytorch'] },
  { canonical: 'TensorFlow', category: 'ai_data', aliases: ['tensorflow', 'keras'] },
  { canonical: 'Scikit-learn', category: 'ai_data', aliases: ['scikit-learn', 'sklearn'] },
  { canonical: 'Pandas', category: 'ai_data', aliases: ['pandas'] },
  { canonical: 'NumPy', category: 'ai_data', aliases: ['numpy'] },
  { canonical: 'Data Analysis', category: 'ai_data', aliases: ['data analysis', 'data analytics', 'analytics'] },
  { canonical: 'Power BI', category: 'ai_data', aliases: ['power bi', 'powerbi'] },
  { canonical: 'Tableau', category: 'ai_data', aliases: ['tableau'] },
  { canonical: 'Apache Spark', category: 'ai_data', aliases: ['spark', 'apache spark', 'pyspark'] },
  { canonical: 'ETL', category: 'ai_data', aliases: ['etl', 'data pipelines', 'airflow'] },

  // Testing
  { canonical: 'Jest', category: 'testing', aliases: ['jest'] },
  { canonical: 'Vitest', category: 'testing', aliases: ['vitest'] },
  { canonical: 'Playwright', category: 'testing', aliases: ['playwright'] },
  { canonical: 'Cypress', category: 'testing', aliases: ['cypress'] },
  { canonical: 'Supertest', category: 'testing', aliases: ['supertest'] },
  { canonical: 'Unit Testing', category: 'testing', aliases: ['unit testing', 'unit tests', 'tdd'] },
  { canonical: 'Integration Testing', category: 'testing', aliases: ['integration testing', 'e2e testing', 'end-to-end testing'] },
  { canonical: 'Postman', category: 'testing', aliases: ['postman'] },

  // Mobile
  { canonical: 'React Native', category: 'mobile', aliases: ['react native'] },
  { canonical: 'Flutter', category: 'mobile', aliases: ['flutter', 'dart'] },
  { canonical: 'Kotlin', category: 'mobile', aliases: ['kotlin', 'android'] },
  { canonical: 'Swift', category: 'mobile', aliases: ['swift', 'ios'] },

  // Design & Product
  { canonical: 'Figma', category: 'design', aliases: ['figma'] },
  { canonical: 'UI/UX', category: 'design', aliases: ['ui/ux', 'ux design', 'ui design', 'user experience', 'user interface'] },
  { canonical: 'Wireframing', category: 'design', aliases: ['wireframing', 'wireframes', 'prototyping'] },
  { canonical: 'Design Systems', category: 'design', aliases: ['design systems', 'design system'] },
  { canonical: 'Product Management', category: 'design', aliases: ['product management', 'roadmapping', 'user research'] },

  // Tools & Process
  { canonical: 'Git', category: 'tools', aliases: ['git', 'github', 'gitlab', 'bitbucket'] },
  { canonical: 'Agile', category: 'tools', aliases: ['agile', 'scrum', 'kanban'] },
  { canonical: 'Jira', category: 'tools', aliases: ['jira', 'confluence'] },
  { canonical: 'System Design', category: 'tools', aliases: ['system design', 'architecture', 'distributed systems'] },
  { canonical: 'Performance Optimization', category: 'tools', aliases: ['performance optimization', 'optimization', 'caching'] },
  { canonical: 'Security', category: 'tools', aliases: ['security', 'owasp', 'rbac', 'encryption'] },

  // Soft Skills
  { canonical: 'Leadership', category: 'soft', aliases: ['leadership', 'mentoring', 'team lead'] },
  { canonical: 'Communication', category: 'soft', aliases: ['communication', 'stakeholder management', 'presentation'] },
  { canonical: 'Problem Solving', category: 'soft', aliases: ['problem solving', 'analytical thinking', 'critical thinking'] },
  { canonical: 'Collaboration', category: 'soft', aliases: ['collaboration', 'cross-functional', 'teamwork'] },
];

export const RESUME_SECTION_PATTERNS: Record<string, string[]> = {
  summary: ['summary', 'objective', 'professional summary', 'profile', 'about me', 'career objective'],
  experience: ['experience', 'work experience', 'employment', 'professional experience', 'career history', 'internships', 'internship'],
  education: ['education', 'academic background', 'qualifications', 'academics'],
  skills: ['skills', 'technical skills', 'core competencies', 'technologies', 'tech stack', 'expertise'],
  projects: ['projects', 'personal projects', 'key projects', 'selected projects', 'academic projects'],
  certifications: ['certifications', 'certificates', 'licenses', 'awards', 'achievements', 'honors'],
};

export const ACTION_VERBS = [
  'built', 'developed', 'designed', 'architected', 'implemented', 'led', 'managed',
  'improved', 'optimized', 'reduced', 'increased', 'launched', 'deployed', 'created',
  'automated', 'delivered', 'engineered', 'scaled', 'migrated', 'integrated',
  'collaborated', 'mentored', 'analyzed', 'accelerated', 'streamlined', 'spearheaded',
  'resolved', 'refactored', 'tested', 'validated', 'established', 'drove', 'achieved',
];

export const STATUS_LABELS: Record<string, string> = {
  applied: 'Applied',
  under_review: 'Under Review',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offered: 'Offered',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  active: 'Active',
  paused: 'Paused',
  closed: 'Closed',
  pending: 'Pending Review',
};

export const ROLE_LABELS: Record<string, string> = {
  job_seeker: 'Job Seeker',
  recruiter: 'Recruiter',
  admin: 'Admin',
};
