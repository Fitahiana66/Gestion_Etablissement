import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Check,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_ACCOUNTS = {
  admin: { email: 'admin@emit.mg', password: 'Admin@123' },
  user: { email: 'agent@emit.mg', password: 'Agent@123' },
};

const FEATURES = [
  { icon: GraduationCap, text: 'Élèves, personnel et participants réunis au même endroit' },
  { icon: ClipboardCheck, text: 'Pointage quotidien simple : présent, retard, absent ou excusé' },
  { icon: BarChart3, text: 'Tableau de bord et statistiques mis à jour en temps réel' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fillDemo = (kind) => {
    const account = DEMO_ACCOUNTS[kind];
    setEmail(account.email);
    setPassword(account.password);
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError('Veuillez renseigner votre adresse e-mail et votre mot de passe.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      const destination = location.state?.from?.pathname || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-visual" aria-hidden="true">
        <div className="login-brand">
          <span className="brand-mark">
            <Check size={23} strokeWidth={3.2} />
          </span>
          <div>
            <span className="login-brand-name">Nash</span>
            <span className="login-brand-sub">Présence</span>
          </div>
        </div>

        <div className="login-hero">
          <span className="login-badge">
            <Sparkles size={14} />
            Plateforme de gestion des présences
          </span>
          <h1>
            Chaque présence compte.
            <span>Le suivi devient simple.</span>
          </h1>
          <p>
            Centralisez le pointage des élèves, du personnel et des participants aux formations
            dans un espace clair, rapide et fiable.
          </p>
          <div className="login-features">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div className="login-feature" key={feature.text}>
                  <span className="feature-icon">
                    <Icon size={18} />
                  </span>
                  <span>{feature.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="login-foot">
          <span>© {new Date().getFullYear()} Nash Présence</span>
          <span>Élèves · Personnel · Formations</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-mobile-brand">
            <span className="brand-mark">
              <Check size={21} strokeWidth={3.2} />
            </span>
            <div>
              <strong>Nash</strong>
              <small>PRÉSENCE</small>
            </div>
          </div>

          <h2>Bon retour 👋</h2>
          <p>Connectez-vous à votre espace pour consulter le tableau de bord et saisir les présences.</p>

          {error && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span className="field-label">Adresse e-mail</span>
              <div className="input-icon">
                <Mail size={17} aria-hidden="true" />
                <input
                  className="input"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder="vous@emit.mg"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={loading}
                  autoFocus
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">Mot de passe</span>
              <div className="input-icon has-action">
                <Lock size={17} aria-hidden="true" />
                <input
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Votre mot de passe"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} className="spin" />
                  Connexion en cours…
                </>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-title">Comptes de démonstration</div>
            <div className="demo-grid">
              <button type="button" className="demo-btn" onClick={() => fillDemo('admin')} disabled={loading}>
                <span className="demo-icon demo-icon-admin">
                  <ShieldCheck size={17} />
                </span>
                <span>
                  <strong>Administrateur</strong>
                  <small>admin@emit.mg</small>
                </span>
              </button>
              <button type="button" className="demo-btn" onClick={() => fillDemo('user')} disabled={loading}>
                <span className="demo-icon demo-icon-user">
                  <UserRound size={17} />
                </span>
                <span>
                  <strong>Utilisateur</strong>
                  <small>agent@emit.mg</small>
                </span>
              </button>
            </div>
            <p className="demo-hint">Cliquez sur un compte pour remplir automatiquement les identifiants.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
