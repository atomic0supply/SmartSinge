import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  Hotel,
  Loader2,
  LogOut,
  MonitorSmartphone,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_ORG_ID,
  createOrg,
  setUserAccess,
  slugify,
  subscribeOrgUsers,
  subscribeOrgs,
} from '../../services/orgs';
import { subscribeScreens } from '../../services/screens';
import { ORG_ROLES, ORG_ROLE_LABELS } from '../../types/models';
import type { Org, OrgRole, Screen, UserAccess } from '../../types/models';

const MODE_SHORT: Record<Screen['mode'], string> = {
  interactive: 'Interactivo',
  'signage-loop': 'Animación',
  'menu-board': 'Carta',
};

function RoleChecks({
  value,
  onChange,
  disabled,
}: {
  value: OrgRole[];
  onChange: (roles: OrgRole[]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ORG_ROLES.map((role) => {
        const active = value.includes(role);
        return (
          <button
            key={role}
            type="button"
            disabled={disabled}
            onClick={() => onChange(active ? value.filter((r) => r !== role) : [...value, role])}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
              active
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-gray-300 text-gray-600 hover:border-gray-500'
            } disabled:opacity-50`}
            title={ORG_ROLE_LABELS[role]}
          >
            {role}
          </button>
        );
      })}
    </div>
  );
}

/** Fila de un empleado existente: edición de roles + revocación. */
function UserRow({ access }: { access: UserAccess }) {
  const [roles, setRoles] = useState<OrgRole[]>(access.roles);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(roles) !== JSON.stringify(access.roles);

  useEffect(() => setRoles(access.roles), [access.roles]);

  const save = async (nextRoles: OrgRole[]) => {
    setBusy(true);
    try {
      await setUserAccess({ email: access.email, orgId: access.orgId, roles: nextRoles });
    } catch (err) {
      console.error('[console] error guardando acceso:', err);
      window.alert('No se pudo guardar el acceso.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-gray-50 px-3 py-2.5">
      <div className="min-w-40">
        <p className="text-sm font-medium text-gray-900">{access.displayName || access.email}</p>
        {access.displayName && <p className="text-xs text-gray-500">{access.email}</p>}
      </div>
      <RoleChecks value={roles} onChange={setRoles} disabled={busy} />
      {dirty && (
        <button
          onClick={() => void save(roles)}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          Guardar
        </button>
      )}
      <button
        onClick={() => {
          if (window.confirm(`¿Revocar el acceso de ${access.email}?`)) void save([]);
        }}
        disabled={busy}
        className="ml-auto text-xs font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
      >
        Revocar
      </button>
    </div>
  );
}

/** Alta de un empleado nuevo en el org. */
function AddUserForm({ orgId }: { orgId: string }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [busy, setBusy] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || roles.length === 0 || busy) return;
    setBusy(true);
    setResetLink(null);
    try {
      const res = await setUserAccess({
        email: email.trim(),
        orgId,
        roles,
        displayName: name.trim() || undefined,
      });
      setResetLink(res.resetLink ?? null);
      setEmail('');
      setName('');
      setRoles([]);
    } catch (err) {
      console.error('[console] error creando acceso:', err);
      window.alert((err as { message?: string }).message ?? 'No se pudo crear el acceso.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!resetLink) return;
    try {
      await navigator.clipboard.writeText(resetLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // portapapeles no disponible: el enlace queda visible para copiar a mano
    }
  };

  return (
    <div className="space-y-2">
      <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre (opcional)"
          className="w-36 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@hotel.com"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
        <RoleChecks value={roles} onChange={setRoles} disabled={busy} />
        <button
          type="submit"
          disabled={busy || !email.trim() || roles.length === 0}
          className="flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Dar acceso
        </button>
      </form>

      {resetLink && (
        <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2.5">
          <p className="min-w-0 flex-1 truncate text-xs text-green-900">
            Acceso creado. Envía este enlace al empleado para que fije su contraseña:{' '}
            <span className="font-mono">{resetLink}</span>
          </p>
          <button
            onClick={() => void copy()}
            className="flex shrink-0 items-center gap-1 rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      )}
    </div>
  );
}

/** Tarjeta de un hotel: sus totems y sus cuentas. */
function OrgCard({ org, screens }: { org: Org; screens: Screen[] }) {
  const [users, setUsers] = useState<UserAccess[] | null>(null);

  useEffect(() => subscribeOrgUsers(org.id, setUsers), [org.id]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-white">
          <Hotel className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-gray-900">{org.name}</h2>
          <p className="text-xs font-mono text-gray-400">{org.id}</p>
        </div>
        <Link
          to={`/admin?org=${org.id}`}
          className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <ExternalLink className="h-4 w-4" />
          Abrir CMS
        </Link>
      </div>

      {/* Totems del hotel */}
      <div className="mb-4">
        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">
          <MonitorSmartphone className="h-4 w-4" />
          Totems ({screens.length})
        </h3>
        {screens.length === 0 ? (
          <p className="text-sm text-gray-400">
            Sin totems. Créalos desde el CMS del hotel (sección Pantallas).
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {screens.map((s) => (
              <a
                key={s.id}
                href={`/s/${s.id}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
                title={`Abrir /s/${s.id}`}
              >
                {s.name} · {MODE_SHORT[s.mode]}
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Cuentas */}
      <div>
        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">
          <Users className="h-4 w-4" />
          Cuentas
        </h3>
        <div className="space-y-2">
          {users === null ? (
            <div className="flex justify-center py-3 text-gray-400">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : (
            users.map((u) => <UserRow key={u.uid} access={u} />)
          )}
          <AddUserForm orgId={org.id} />
        </div>
      </div>
    </div>
  );
}

/**
 * Consola de LUMEN (solo superadmins): alta de hoteles, visión de sus totems
 * y gestión de cuentas de empleados con roles por sección.
 */
export default function ConsolePanel() {
  const { user, signOutUser } = useAuth();
  const [orgs, setOrgs] = useState<Org[] | null>(null);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => subscribeOrgs(setOrgs), []);
  useEffect(() => subscribeScreens(setScreens), []);

  // La instalación original aparece siempre como org "default".
  const allOrgs = useMemo(() => {
    const list = orgs ?? [];
    if (list.some((o) => o.id === DEFAULT_ORG_ID)) return list;
    return [{ id: DEFAULT_ORG_ID, name: 'Instalación principal', createdAt: '' }, ...list];
  }, [orgs]);

  const screensByOrg = useMemo(() => {
    const map = new Map<string, Screen[]>();
    for (const s of screens) {
      const list = map.get(s.orgId) ?? [];
      list.push(s);
      map.set(s.orgId, list);
    }
    return map;
  }, [screens]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      await createOrg(newName.trim());
      setNewName('');
    } catch (err) {
      console.error('[console] error creando hotel:', err);
      window.alert('No se pudo crear el hotel.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      {/* Cabecera */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gray-900 text-white">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">Consola LUMEN</h1>
              <p className="text-xs text-gray-500">Hoteles, totems y cuentas</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-gray-500 sm:block">{user?.email}</span>
            <Link to="/admin" className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Ir al CMS
            </Link>
            <button
              onClick={signOutUser}
              className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <LogOut className="h-4 w-4" />
              Salir
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        {/* Alta de hotel */}
        <form
          onSubmit={handleCreate}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="min-w-52 flex-1">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nombre del hotel/negocio (p. ej. Hotel Alua)"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-gray-900 focus:outline-none"
            />
            {newName.trim() && (
              <p className="mt-1 text-xs text-gray-400">
                id: <span className="font-mono">{slugify(newName)}</span>
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={creating || !newName.trim()}
            className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 font-medium text-white disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Añadir hotel
          </button>
        </form>

        {/* Hoteles */}
        {orgs === null ? (
          <div className="flex justify-center py-16 text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          allOrgs.map((org) => (
            <OrgCard key={org.id} org={org} screens={screensByOrg.get(org.id) ?? []} />
          ))
        )}
      </div>
    </div>
  );
}
