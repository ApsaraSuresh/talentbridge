// frontend/src/components/shared/SkillInput.jsx
// Searchable skill input with suggestions — preserves design
import { useState, useRef, useEffect } from 'react';

const SKILL_SUGGESTIONS = [
  'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP',
  'Swift', 'Kotlin', 'Scala', 'R', 'MATLAB',
  'React', 'React.js', 'Angular', 'Vue', 'Vue.js', 'HTML', 'CSS', 'SASS', 'Tailwind', 'Bootstrap',
  'jQuery', 'Next.js', 'Nuxt', 'Svelte',
  'Node.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'Rails', 'Laravel', 'ASP.NET',
  'MongoDB', 'PostgreSQL', 'MySQL', 'SQLite', 'Redis', 'Elasticsearch', 'Cassandra', 'DynamoDB', 'Firebase',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Jenkins', 'GitHub Actions', 'CI/CD', 'Linux',
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Scikit-learn',
  'Pandas', 'NumPy', 'Data Science', 'NLP', 'Computer Vision', 'Tableau', 'Power BI',
  'Git', 'REST API', 'GraphQL', 'Microservices', 'Agile', 'Scrum',
  'Figma', 'Photoshop', 'UI/UX Design', 'Adobe XD',
  'Selenium', 'Jest', 'Cypress', 'JUnit', 'Testing',
  'React Native', 'Flutter', 'Android', 'iOS', 'Ionic',
  'Blockchain', 'Solidity', 'Web3', 'Ethereum',
  'DevOps', 'SRE', 'Cloud Architecture', 'System Design',
];

export default function SkillInput({ skills = [], onChange }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef();

  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); return; }
    const q = query.toLowerCase();
    const matches = SKILL_SUGGESTIONS
      .filter(s => s.toLowerCase().includes(q) && !skills.map(sk => sk.toLowerCase()).includes(s.toLowerCase()))
      .slice(0, 8);
    setSuggestions(matches);
  }, [query, skills]);

  const addSkill = (skill) => {
    if (!skill.trim()) return;
    const normalized = skill.trim();
    if (!skills.map(s => s.toLowerCase()).includes(normalized.toLowerCase())) {
      onChange([...skills, normalized]);
    }
    setQuery('');
    setSuggestions([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && query.trim()) {
      e.preventDefault();
      addSkill(suggestions[0] || query);
    }
    if (e.key === 'Backspace' && !query && skills.length > 0) {
      onChange(skills.slice(0, -1));
    }
    if (e.key === 'Escape') { setSuggestions([]); setShowSuggestions(false); }
  };

  return (
    <div style={{ position: 'relative' }}>
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', gap: 6,
          padding: '8px 10px', border: '1.5px solid var(--border)',
          borderRadius: 'var(--radius-md)', background: 'var(--card)',
          cursor: 'text', minHeight: 44,
          transition: 'border-color 0.18s',
        }}
        onFocus={() => setShowSuggestions(true)}
        onClick={() => inputRef.current?.focus()}
      >
        {skills.map(skill => (
          <div key={skill} className="skill-chip">
            {skill}
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onChange(skills.filter(s => s !== skill)); }}
            >×</button>
          </div>
        ))}
        <input
          ref={inputRef}
          value={query}
          onChange={e => { setQuery(e.target.value); setShowSuggestions(true); }}
          onKeyDown={handleKeyDown}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
          placeholder={skills.length === 0 ? 'Type a skill and press Enter...' : 'Add more skills...'}
          style={{
            border: 'none', outline: 'none', background: 'transparent',
            fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)',
            flex: 1, minWidth: 160,
          }}
        />
      </div>

      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="card" style={{
          position: 'absolute', top: '100%', left: 0, right: 0,
          zIndex: 100, padding: '6px 0', marginTop: 4,
          borderRadius: 'var(--radius-md)', maxHeight: 240, overflowY: 'auto',
        }}>
          {suggestions.map(s => (
            <div
              key={s}
              onMouseDown={() => addSkill(s)}
              style={{
                padding: '9px 16px', fontSize: 14, cursor: 'pointer',
                transition: 'background 0.1s',
              }}
              onMouseEnter={e => e.target.style.background = 'var(--surface)'}
              onMouseLeave={e => e.target.style.background = 'transparent'}
            >
              {s}
            </div>
          ))}
          {query && !suggestions.find(s => s.toLowerCase() === query.toLowerCase()) && (
            <div
              onMouseDown={() => addSkill(query)}
              style={{ padding: '9px 16px', fontSize: 14, cursor: 'pointer', color: 'var(--accent-dark)', fontStyle: 'italic' }}
              onMouseEnter={e => e.target.style.background = 'var(--surface)'}
              onMouseLeave={e => e.target.style.background = 'transparent'}
            >
              + Add "{query}"
            </div>
          )}
        </div>
      )}

      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
        Press Enter to add · Click × to remove
      </div>
    </div>
  );
}