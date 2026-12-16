import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  GraduationCap,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Paginator from '../components/Paginator.jsx';
import RatePill from '../components/RatePill.jsx';
import TableSkeleton from '../components/TableSkeleton.jsx';
import { usePagination } from '../utils/usePagination.js';
import { fullName, todayISO } from '../utils/format.js';

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  gender: 'M',
  birthDate: '',
  classId: '',
  matricule: '',
  guardianName: '',
  guardianPhone: '',
  email: '',
};

function StudentModal({ open, student, classes, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    if (student) {
      setForm({
        firstName: student.firstName || '',
        lastName: student.lastName || '',
        gender: student.gender || 'M',
        birthDate: student.birthDate ? String(student.birthDate).slice(0, 10) : '',
        classId: student.classId ? String(student.classId) : '',
        matricule: student.matricule || '',
        guardianName: student.guardianName || '',
        guardianPhone: student.guardianPhone || '',
        email: student.email || '',
      });
    } else {
      setForm({ ...EMPTY_FORM, classId: classes[0] ? String(classes[0].id) : '' });
    }
  }, [open, student, classes]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Le prénom et le nom sont obligatoires.');
      return;
    }
    if (!form.classId) {
      setError('Veuillez sélectionner une classe.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        gender: form.gender,
        birthDate: form.birthDate || null,
        classId: Number(form.classId),
        matricule: form.matricule.trim() || undefined,
        guardianName: form.guardianName.trim() || null,
        guardianPhone: form.guardianPhone.trim() || null,
        email: form.email.trim() || null,
      };
      const saved = student
        ? await api.put(`/students/${student.id}`, payload)
        : await api.post('/students', payload);
      onSaved(saved, !student);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={student ? 'Modifier l’élève' : 'Nouvel élève'}
      subtitle={
        student
          ? `${student.matricule} · ${student.className}`
          : 'Renseignez les informations de l’élève. Le matricule peut être généré automatiquement.'
      }
      onClose={saving ? undefined : onClose}
      size="lg"
      icon={GraduationCap}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {error && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}
          {classes.length === 0 && (
            <div className="info-banner">
              <Info size={17} />
              <span>Aucune classe n’est disponible. Créez d’abord une classe depuis la page « Classes ».</span>
            </div>
          )}
          <div className="form-grid">
            <Field label="Prénom" required>
              <input
                className="input"
                value={form.firstName}
                onChange={set('firstName')}
                placeholder="Ex. Miora"
                maxLength={80}
                autoFocus
              />
            </Field>
            <Field label="Nom" required>
              <input
                className="input"
                value={form.lastName}
                onChange={set('lastName')}
                placeholder="Ex. Rakotomalala"
                maxLength={80}
              />
            </Field>
            <Field label="Sexe">
              <select className="input" value={form.gender} onChange={set('gender')}>
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </Field>
            <Field label="Date de naissance">
              <input
                className="input"
                type="date"
                value={form.birthDate}
                onChange={set('birthDate')}
                max={todayISO()}
              />
            </Field>
            <Field label="Classe" required>
              <select className="input" value={form.classId} onChange={set('classId')}>
                <option value="">Sélectionner une classe</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Matricule"
              hint={
                student
                  ? 'Laissez vide pour conserver le matricule actuel.'
                  : 'Laissez vide pour générer automatiquement un matricule (ELV-…).'
              }
            >
              <input
                className="input"
                value={form.matricule}
                onChange={set('matricule')}
                placeholder="Auto"
                maxLength={40}
              />
            </Field>
            <Field label="Tuteur / Parent">
              <input
                className="input"
                value={form.guardianName}
                onChange={set('guardianName')}
                placeholder="Nom du tuteur"
                maxLength={120}
              />
            </Field>
            <Field label="Téléphone du tuteur">
              <input
                className="input"
                value={form.guardianPhone}
                onChange={set('guardianPhone')}
                placeholder="034 00 000 00"
                maxLength={40}
              />
            </Field>
            <Field label="Adresse e-mail" className="field-full">
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="eleve@emit.mg"
                maxLength={160}
              />
            </Field>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || classes.length === 0}>
            {saving && <Loader2 size={17} className="spin" />}
            {student ? 'Enregistrer les modifications' : 'Ajouter l’élève'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Students() {
  const { isAdmin } = useAuth();
  const { meta, refreshMeta } = useMeta();
  const toast = useToast();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [modal, setModal] = useState({ open: false, editing: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.get('/students');
      setStudents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      if (classFilter && String(student.classId) !== String(classFilter)) return false;
      if (!query) return true;
      return `${student.firstName} ${student.lastName} ${student.matricule} ${student.className} ${student.guardianName || ''} ${student.guardianPhone || ''} ${student.email || ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [students, search, classFilter]);

  const { page, setPage, pageCount, paged, total } = usePagination(filtered, 8);

  const handleSaved = async (saved, created) => {
    toast.success(
      created
        ? `${fullName(saved)} a été ajouté(e) à la liste des élèves.`
        : `Les informations de ${fullName(saved)} ont été mises à jour.`
    );
    setModal({ open: false, editing: null });
    await Promise.all([load({ silent: true }), refreshMeta()]);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/students/${deleting.id}`);
      toast.success(`${fullName(deleting)} a été supprimé(e).`);
      setDeleting(null);
      await Promise.all([load({ silent: true }), refreshMeta()]);
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setClassFilter('');
  };

  const hasFilters = Boolean(search.trim() || classFilter);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Gestion"
        title="Élèves"
        description="Consultez et gérez les élèves inscrits dans l’établissement, leur classe et leurs contacts."
        actions={
          isAdmin ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setModal({ open: true, editing: null })}
            >
              <Plus size={18} />
              Nouvel élève
            </button>
          ) : null
        }
      />

      {!isAdmin && (
        <div className="info-banner">
          <Info size={17} />
          <span>
            Mode consultation : seuls les administrateurs peuvent ajouter, modifier ou supprimer des
            élèves. Vous pouvez saisir leurs présences depuis l’onglet « Présences ».
          </span>
        </div>
      )}

      <div className="card toolbar">
        <div className="input-icon toolbar-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Rechercher un élève, un matricule, un tuteur…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Rechercher un élève"
          />
        </div>
        <select
          className="input filter-select"
          value={classFilter}
          onChange={(event) => setClassFilter(event.target.value)}
          aria-label="Filtrer par classe"
        >
          <option value="">Toutes les classes</option>
          {meta.classes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <span className="toolbar-count">
          {filtered.length} élève{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="card table-card">
        {loading ? (
          <TableSkeleton rows={6} columns={isAdmin ? 6 : 5} />
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger les élèves"
            description={error}
            action={
              <button type="button" className="btn btn-primary" onClick={() => load()}>
                <RefreshCw size={16} />
                Réessayer
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={hasFilters ? Search : GraduationCap}
            title={hasFilters ? 'Aucun résultat' : 'Aucun élève enregistré'}
            description={
              hasFilters
                ? 'Aucun élève ne correspond à votre recherche ou à la classe sélectionnée.'
                : 'Ajoutez votre premier élève pour commencer à suivre les présences.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  <RotateCcw size={16} />
                  Réinitialiser les filtres
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setModal({ open: true, editing: null })}
                >
                  <Plus size={17} />
                  Ajouter un élève
                </button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Élève</th>
                    <th>Matricule</th>
                    <th>Classe</th>
                    <th>Contact tuteur</th>
                    <th>Présence 30 j</th>
                    {isAdmin && <th className="th-actions">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {paged.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar person={student} />
                          <div>
                            <div className="person-name">{fullName(student)}</div>
                            <div className="person-sub">
                              {student.email || (student.gender === 'F' ? 'Fille' : 'Garçon')}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="mono">{student.matricule}</span>
                      </td>
                      <td>
                        <span className="group-pill">{student.className}</span>
                      </td>
                      <td>
                        {student.guardianName ? (
                          <div>
                            <div className="cell-main">{student.guardianName}</div>
                            <div className="person-sub">{student.guardianPhone || '—'}</div>
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        <RatePill rate={student.attendanceRate} />
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => setModal({ open: true, editing: student })}
                              title="Modifier"
                              aria-label={`Modifier ${fullName(student)}`}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => setDeleting(student)}
                              title="Supprimer"
                              aria-label={`Supprimer ${fullName(student)}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paginator
              page={page}
              pageCount={pageCount}
              onChange={setPage}
              total={total}
              perPage={8}
              label="élèves"
            />
          </>
        )}
      </div>

      <StudentModal
        open={modal.open}
        student={modal.editing}
        classes={meta.classes}
        onClose={() => setModal({ open: false, editing: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer l’élève"
        message={
          deleting
            ? `Supprimer définitivement ${fullName(deleting)} (${deleting.matricule}) ? Toutes ses présences enregistrées seront également supprimées. Cette action est irréversible.`
            : ''
        }
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => !deleteBusy && setDeleting(null)}
      />
    </div>
  );
}
