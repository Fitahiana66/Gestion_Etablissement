import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Field from '../components/Field.jsx';
import Avatar from '../components/Avatar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Paginator from '../components/Paginator.jsx';
import TableSkeleton from '../components/TableSkeleton.jsx';
import { usePagination } from '../utils/usePagination.js';
import { formatDate } from '../utils/format.js';

const EMPTY_FORM = { fullName: '', email: '', role: 'user', password: '', isActive: true };

function UserModal({ open, account, currentUserId, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isSelf = Boolean(account && account.id === currentUserId);

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    if (account) {
      setForm({
        fullName: account.fullName || '',
        email: account.email || '',
        role: account.role || 'user',
        password: '',
        isActive: Boolean(account.isActive),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, account]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.fullName.trim()) {
      setError('Le nom complet est obligatoire.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    if (!account && form.password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (account && form.password && form.password.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
        isActive: form.isActive,
      };
      if (form.password) payload.password = form.password;
      const saved = account
        ? await api.put(`/users/${account.id}`, payload)
        : await api.post('/users', payload);
      onSaved(saved, !account);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={account ? 'Modifier l’utilisateur' : 'Nouvel utilisateur'}
      subtitle={
        account
          ? 'Mettez à jour les informations, le rôle ou l’accès de ce compte.'
          : 'Créez un compte d’accès à l’application. Choisissez le rôle avec soin.'
      }
      onClose={saving ? undefined : onClose}
      icon={account ? UserCog : Plus}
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
            <Field label="Nom complet" required className="field-full">
              <input
                className="input"
                value={form.fullName}
                onChange={set('fullName')}
                placeholder="Ex. Mihary Rakoto"
                maxLength={120}
                autoFocus
              />
            </Field>
            <Field label="Adresse e-mail" required className="field-full">
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="prenom.nom@emit.mg"
                maxLength={160}
              />
            </Field>
            <Field label="Rôle" required hint={isSelf ? 'Vous ne pouvez pas modifier votre propre rôle.' : 'L’administrateur gère les données et les comptes ; l’utilisateur saisit les présences.'}>
              <select className="input" value={form.role} onChange={set('role')} disabled={isSelf}>
                <option value="user">Utilisateur</option>
                <option value="admin">Administrateur</option>
              </select>
            </Field>
            <Field
              label={account ? 'Nouveau mot de passe' : 'Mot de passe'}
              required={!account}
              hint={
                account
                  ? 'Laissez vide pour conserver le mot de passe actuel. 8 caractères minimum.'
                  : '8 caractères minimum.'
              }
            >
              <input
                className="input"
                type="password"
                value={form.password}
                onChange={set('password')}
                placeholder={account ? '••••••••' : 'Mot de passe sécurisé'}
                autoComplete="new-password"
                maxLength={200}
              />
            </Field>
            <div className="field-full">
              <label className="switch-row">
                <input
                  type="checkbox"
                  className="switch-input"
                  checked={form.isActive}
                  onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
                  disabled={isSelf}
                />
                <span className="switch-track" aria-hidden="true" />
                <span className="switch-text">
                  <strong>Compte actif</strong>
                  <small>
                    {isSelf
                      ? 'Vous ne pouvez pas désactiver votre propre compte.'
                      : 'Un compte désactivé ne peut plus se connecter à l’application.'}
                  </small>
                </span>
              </label>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <Loader2 size={17} className="spin" />}
            {account ? 'Enregistrer les modifications' : 'Créer le compte'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Users() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, editing: null });
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const data = await api.get('/users');
      setAccounts(data);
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
    if (!query) return accounts;
    return accounts.filter((account) =>
      `${account.fullName} ${account.email} ${account.role === 'admin' ? 'administrateur' : 'utilisateur'}`
        .toLowerCase()
        .includes(query)
    );
  }, [accounts, search]);

  const { page, setPage, pageCount, paged, total } = usePagination(filtered, 8);

  const handleSaved = async (saved, created) => {
    toast.success(
      created
        ? `Le compte de ${saved.fullName} a été créé.`
        : `Le compte de ${saved.fullName} a été mis à jour.`
    );
    setModal({ open: false, editing: null });
    await load({ silent: true });
    if (saved.id === user?.id) await refreshUser();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/users/${deleting.id}`);
      toast.success(`Le compte de ${deleting.fullName} a été supprimé.`);
      setDeleting(null);
      await load({ silent: true });
    } catch (err) {
      toast.error(err.message);
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const adminCount = accounts.filter((account) => account.role === 'admin' && account.isActive).length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Administration"
        title="Utilisateurs"
        description="Gérez les comptes qui accèdent à Nash Présence et leurs permissions."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModal({ open: true, editing: null })}
          >
            <Plus size={18} />
            Nouvel utilisateur
          </button>
        }
      />

      <div className="role-info-grid">
        <div className="role-info-card">
          <span className="role-info-icon role-admin">
            <ShieldCheck size={19} />
          </span>
          <div>
            <strong>Administrateur</strong>
            <p>
              Accès complet : présences, tableau de bord, gestion des élèves, du personnel, des
              formations et des utilisateurs.
            </p>
          </div>
        </div>
        <div className="role-info-card">
          <span className="role-info-icon role-user">
            <UserCog size={19} />
          </span>
          <div>
            <strong>Utilisateur</strong>
            <p>
              Accès au tableau de bord, à la saisie des présences et à la consultation des listes
              (lecture seule).
            </p>
          </div>
        </div>
      </div>

      <div className="card toolbar">
        <div className="input-icon toolbar-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Rechercher un nom, un e-mail, un rôle…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Rechercher un utilisateur"
          />
        </div>
        <span className="toolbar-count">
          {filtered.length} compte{filtered.length > 1 ? 's' : ''} · {adminCount} admin{adminCount > 1 ? 's' : ''} actif{adminCount > 1 ? 's' : ''}
        </span>
      </div>

      <div className="card table-card">
        {loading ? (
          <TableSkeleton rows={4} columns={5} />
        ) : error ? (
          <EmptyState
            icon={AlertCircle}
            title="Impossible de charger les utilisateurs"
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
            icon={Search}
            title="Aucun compte trouvé"
            description="Aucun utilisateur ne correspond à votre recherche."
            action={
              <button type="button" className="btn btn-secondary" onClick={() => setSearch('')}>
                Effacer la recherche
              </button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Utilisateur</th>
                    <th>Rôle</th>
                    <th>Statut</th>
                    <th>Créé le</th>
                    <th className="th-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((account) => {
                    const isSelf = account.id === user?.id;
                    return (
                      <tr key={account.id}>
                        <td>
                          <div className="person-cell">
                            <Avatar name={account.fullName} />
                            <div>
                              <div className="person-name">
                                {account.fullName}
                                {isSelf && <span className="self-tag">Vous</span>}
                              </div>
                              <div className="person-sub">{account.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${account.role === 'admin' ? 'badge-violet' : 'badge-slate'}`}>
                            {account.role === 'admin' ? 'Administrateur' : 'Utilisateur'}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${account.isActive ? 'badge-green' : 'badge-red'}`}>
                            <span className="dot" />
                            {account.isActive ? 'Actif' : 'Désactivé'}
                          </span>
                        </td>
                        <td>{formatDate(account.createdAt)}</td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn"
                              onClick={() => setModal({ open: true, editing: account })}
                              title="Modifier"
                              aria-label={`Modifier ${account.fullName}`}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn danger"
                              onClick={() => setDeleting(account)}
                              disabled={isSelf}
                              title={isSelf ? 'Vous ne pouvez pas supprimer votre propre compte' : 'Supprimer'}
                              aria-label={`Supprimer ${account.fullName}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Paginator
              page={page}
              pageCount={pageCount}
              onChange={setPage}
              total={total}
              perPage={8}
              label="comptes"
            />
          </>
        )}
      </div>

      <div className="info-banner info-banner-soft">
        <Info size={17} />
        <span>
          Sécurité : un administrateur actif doit toujours subsister. Vous ne pouvez ni désactiver ni
          supprimer votre propre compte.
        </span>
      </div>

      <UserModal
        open={modal.open}
        account={modal.editing}
        currentUserId={user?.id}
        onClose={() => setModal({ open: false, editing: null })}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Supprimer l’utilisateur"
        message={
          deleting
            ? `Supprimer définitivement le compte de ${deleting.fullName} (${deleting.email}) ? Cette personne ne pourra plus se connecter. Les présences qu’elle a enregistrées sont conservées.`
            : ''
        }
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => !deleteBusy && setDeleting(null)}
      />
    </div>
  );
}
