import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  GraduationCap,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  School,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { todayISO } from '../utils/format.js';

const LEVEL_SUGGESTIONS = ['6ème', '5ème', '4ème', '3ème', 'Seconde', 'Première', 'Terminale'];

function ClassModal({ open, classe, currentYear, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', level: '', academicYear: currentYear });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    setForm(
      classe
        ? { name: classe.name || '', level: classe.level || '', academicYear: classe.academicYear || currentYear }
        : { name: '', level: '', academicYear: currentYear }
    );
  }, [open, classe, currentYear]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.level.trim() || !form.academicYear.trim()) {
      setError('Le nom, le niveau et l’année scolaire sont obligatoires.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        level: form.level.trim(),
        academicYear: form.academicYear.trim(),
      };
      const saved = classe
        ? await api.put(`/classes/${classe.id}`, payload)
        : await api.post('/classes', payload);
      onSaved(saved, !classe);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={classe ? 'Modifier la classe' : 'Nouvelle classe'}
      subtitle={
        classe
          ? `${classe.studentCount} élève${classe.studentCount > 1 ? 's' : ''} rattaché${classe.studentCount > 1 ? 's' : ''}`
          : 'Créez une classe pour y rattacher des élèves.'
      }
      onClose={saving ? undefined : onClose}
      icon={School}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {error && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}
          <div className="form-grid">
            <Field label="Nom de la classe" required className="field-full">
              <input
                className="input"
                value={form.name}
                onChange={set('name')}
                placeholder="Ex. 6ème A"
                maxLength={80}
                autoFocus
              />
            </Field>
            <Field label="Niveau" required>
              <input
                className="input"
                list="class-levels-list"
                value={form.level}
                onChange={set('level')}
                placeholder="Ex. 6ème"
                maxLength={50}
              />
              <datalist id="class-levels-list">
                {LEVEL_SUGGESTIONS.map((level) => (
                  <option key={level} value={level} />
                ))}
              </datalist>
            </Field>
            <Field label="Année scolaire" required>
              <input
                className="input"
                value={form.academicYear}
                onChange={set('academicYear')}
                placeholder="Ex. 2026-2027"
                maxLength={20}
              />
            </Field>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Loader2 size={17} className="spin" />}
            {classe ? 'Enregistrer les modifications' : 'Créer la classe'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Classes() {
  const { isAdmin } = useAuth();
  const { meta, refreshMeta } = useMeta();
  const toast = useToast();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({ open: false, editing: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.get('/classes');
      setClasses(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = async (saved, created) => {
    toast.success(created ? `La classe « ${saved.name} » a été créée.` : `La classe « ${saved.name} » a été mise à jour.`);
    setModal({ open: false, editing: null });
    await Promise.all([load({ silent: true }), refreshMeta()]);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/classes/${deleting.id}`);
      toast.success(`La classe « ${deleting.name} » a été supprimée.`);
      setDeleting(null);
      await Promise.all([load({ silent: true }), refreshMeta()]);
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const totalStudents = classes.reduce((sum, item) => sum + item.studentCount, 0);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gestion · Référentiel"
        title="Classes"
        description="Organisez les classes de l’établissement. Chaque classe regroupe les élèves suivis dans les présences."
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModal({ open: true, editing: null })}
            >
              <Plus size={18} />
              Nouvelle classe
            </button>
          ) : null
        }
      />

      {!isAdmin && (
        <div className="info-banner">
          <Info size={17} />
          <span>Mode consultation : seuls les administrateurs peuvent modifier les classes.</span>
        </div>
      )}

      {loading ? (
        <div className="entity-grid">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div className="entity-card" key={i}>
              <div className="skeleton" style={{ width: 46, height: 46, borderRadius: 14 }} />
              <div className="skeleton" style={{ width: '45%', height: 12 }} />
              <div className="skeleton" style={{ width: '65%', height: 20 }} />
              <div className="skeleton" style={{ width: '55%', height: 12 }} />
              <div className="skeleton" style={{ width: '100%', height: 44, marginTop: 6 }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card">
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger les classes"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={() => load()}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            }
          />
        </div>
      ) : classes.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={School}
            title="Aucune classe pour le moment"
            description="Créez vos classes (6ème A, 5ème B, Terminale D…) pour pouvoir y rattacher des élèves."
            action={
              isAdmin ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setModal({ open: true, editing: null })}
                >
                  <Plus size={17} />
                  Créer une classe
                </button>
              ) : null
            }
          />
        </div>
      ) : (
        <>
          <div className="summary-line">
            <span className="soft-pill">
              <School size={14} />
              {classes.length} classe{classes.length > 1 ? 's' : ''}
            </span>
            <span className="soft-pill">
              <GraduationCap size={14} />
              {totalStudents} élève{totalStudents > 1 ? 's' : ''}
            </span>
          </div>

          <div className="entity-grid">
            {classes.map((classe) => (
              <article className="entity-card" key={classe.id}>
                <div className="entity-card-top">
                  <span className="entity-icon">
                    <School size={22} />
                  </span>
                  {isAdmin && (
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setModal({ open: true, editing: classe })}
                        title="Modifier"
                        aria-label={`Modifier ${classe.name}`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => setDeleting(classe)}
                        title="Supprimer"
                        aria-label={`Supprimer ${classe.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <span className="entity-kicker">{classe.level}</span>
                  <h2 className="entity-title">{classe.name}</h2>
                  <p className="entity-sub">
                    <Clock size={13} aria-hidden="true" /> Année scolaire {classe.academicYear}
                  </p>
                </div>
                <div className="entity-card-foot">
                  <div className="entity-count">
                    <strong>{classe.studentCount}</strong>
                    <span>élève{classe.studentCount > 1 ? 's' : ''}</span>
                  </div>
                  <Link to="/presences/eleves" className="card-link">
                    Présences
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <ClassModal
        open={modal.open}
        classe={modal.editing}
        currentYear={meta.currentAcademicYear || '2026-2027'}
        onClose={() => setModal({ open: false, editing: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer la classe"
        message={
          deleting
            ? `Supprimer la classe « ${deleting.name} » ? Cette action est impossible si des élèves y sont encore rattachés : déplacez-les ou supprimez-les d’abord.`
            : ''
        }
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => !deleteBusy && setDeleting(null)}
      />
    </div>
  );
}
