// Built-in keyword matcher: compares the skills named in a job description with those in a resume.
const SKILLS = {
  Python: ['python'], Java: ['java'], JavaScript: ['javascript', 'js'], TypeScript: ['typescript'],
  'C++': ['c++'], 'C#': ['c#'], SQL: ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite'], R: ['r programming', 'r language'],
  HTML: ['html', 'html5'], CSS: ['css', 'css3'], React: ['react', 'react.js', 'reactjs'], Angular: ['angular'], Vue: ['vue', 'vue.js'],
  'Node.js': ['node', 'node.js', 'nodejs'], Express: ['express.js', 'expressjs'], Django: ['django'], Flask: ['flask'],
  FastAPI: ['fastapi'], 'Spring Boot': ['spring boot'], MongoDB: ['mongodb', 'mongoose'],
  'REST APIs': ['rest api', 'rest apis', 'restful'], Git: ['git', 'github', 'gitlab'], Docker: ['docker'],
  Kubernetes: ['kubernetes'], AWS: ['aws', 'amazon web services'], Azure: ['azure'], 'Google Cloud': ['google cloud', 'gcp'],
  Linux: ['linux'], 'CI/CD': ['ci/cd', 'continuous integration'], 'Machine Learning': ['machine learning', 'ml'],
  'Deep Learning': ['deep learning'], NLP: ['nlp', 'natural language processing'], 'Computer Vision': ['computer vision', 'opencv'],
  LLMs: ['llm', 'llms', 'large language models', 'generative ai', 'genai'], TensorFlow: ['tensorflow'], PyTorch: ['pytorch'],
  'scikit-learn': ['scikit-learn', 'sklearn'], pandas: ['pandas'], NumPy: ['numpy'], Tableau: ['tableau'],
  'Power BI': ['power bi', 'powerbi'], Excel: ['microsoft excel', 'ms excel', 'advanced excel'], Statistics: ['statistics', 'statistical'],
  'Data Analysis': ['data analysis', 'data analytics'], 'Data Visualisation': ['data visualization', 'data visualisation'],
  'Data Structures': ['data structures', 'dsa', 'algorithms'], OOP: ['oop', 'object oriented', 'object-oriented'],
  Agile: ['agile', 'scrum'], Communication: ['communication'], Teamwork: ['teamwork', 'collaboration', 'team player'],
};

// Words that are also ordinary English only count when capitalised like the product name.
const CASED = { Express: /\bExpress\b/, 'REST APIs': /\bREST\b/, Excel: /\bExcel\b(?! (at|in)\b)/ };

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function findSkills(text = '') {
  const lower = text.toLowerCase();
  // A term must not be part of a longer word: "java" must not match "javascript".
  const has = (term) => new RegExp(`(?<![a-z0-9+#])(?<![a-z0-9]\\.)${escape(term)}(?![a-z0-9+#]|\\.[a-z0-9])`).test(lower);
  return Object.keys(SKILLS).filter((skill) => SKILLS[skill].some(has) || CASED[skill]?.test(text));
}

export function matchResume(resume, jobDescription) {
  const wanted = findSkills(jobDescription);
  const mine = new Set(findSkills(resume));
  const matched = wanted.filter((s) => mine.has(s));
  const missing = wanted.filter((s) => !mine.has(s));
  const score = wanted.length ? Math.round((matched.length / wanted.length) * 100) : null;
  return { score, matched, missing, method: 'keyword' };
}
