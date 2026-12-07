import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';
export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-[var(--app-bg)] px-6 text-center"><div><div className="mx-auto grid size-12 place-items-center rounded-xl bg-indigo-600 text-lg font-bold text-white">P</div><h1 className="mt-4 text-2xl font-bold">Page not found</h1><p className="mt-2 text-sm text-[var(--app-muted)]">The page you're looking for does not exist.</p><Link className="mt-5 inline-block" to="/dashboard"><Button>Back to dashboard</Button></Link></div></main>;
}
