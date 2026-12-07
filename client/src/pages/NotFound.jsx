import { Link } from 'react-router-dom';
export default function NotFound() {
  return <main className="not-found"><div className="brand-mark">P</div><h1>Page not found</h1><p>The page you're looking for does not exist.</p><Link className="primary-button" to="/dashboard">Back to dashboard</Link></main>;
}
