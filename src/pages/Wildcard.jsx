import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ParticleBackground from '../components/ParticleBackground';

export default function Wildcard() {
  return (
    <div className="min-h-full">
      <Navbar />
      <ParticleBackground />
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="mb-4 text-6xl font-black text-dh-secondary">404</h1>
        <p className="text-white/80">We couldn't find that page.</p>
        <Link to="/" className="mt-6 inline-block rounded-md bg-dh-primary px-4 py-2 text-white shadow-neon">Go Home</Link>
      </main>
    </div>
  );
}
