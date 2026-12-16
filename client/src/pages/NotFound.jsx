import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="not-found">
      <span className="not-found-code">404</span>
      <h1>Page introuvable</h1>
      <p>La page que vous recherchez n’existe pas ou a été déplacée.</p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={17} />
        Retour au tableau de bord
      </Link>
    </div>
  );
}
