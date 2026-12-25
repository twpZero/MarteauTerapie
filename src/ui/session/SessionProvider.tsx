import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { generateSigningIdentity, type SigningIdentity } from '@/core';
import type { TextTranslator } from '@/modules/catalog';
import { identityOf, registerUser, type UserProfile } from '@/modules/identity';
import { tenantsOf, type Tenant } from '@/modules/tenancy';
import { newId } from '../common/ids';
import type { RangeServices } from '../range/RangesProvider';
import { useRuntime, useRuntimeState } from '../runtime/RuntimeProvider';
import type { SyncService } from '../sync/SyncProvider';
import type { XapiService } from '../integrations/xapi';
import type { KeyringService } from '../classroom/keys';
import type { VideoService } from '../classroom/video';

/** Device services the UI needs; the app wires real adapters, tests wire fakes. */
export interface DeviceServices {
  keys: {
    get(userId: string): SigningIdentity | undefined;
    users(): string[];
    save(userId: string, identity: SigningIdentity): Promise<void>;
  };
  settings: {
    get<T>(key: string): T | undefined;
    set(key: string, value: unknown): Promise<void>;
  };
  ranges: RangeServices;
  sync: SyncService;
  xapi: XapiService;
  keyring: KeyringService;
  video: VideoService;
  /** Suggests translations of courses, on the device. */
  translator: TextTranslator;
}

/** Takes over an attendee's account: the id staff created and its claim code. */
export interface ProfileClaim {
  userId: string;
  tenant: string;
  code: string;
}

interface Session {
  device: DeviceServices;
  /** Active local profile, if any. */
  user: UserProfile | undefined;
  /** Active organisation, if the user belongs to it. */
  tenant: Tenant | undefined;
  /** Profiles that have a key on this device. */
  localProfiles: UserProfile[];
  myTenants: Tenant[];
  /** Creates a local profile; `claim` takes over an account kept for an attendee. */
  createProfile(displayName: string, claim?: ProfileClaim): Promise<void>;
  switchProfile(userId: string | undefined): Promise<void>;
  /** Keep a key approved by another device of the same person, and switch to it. */
  adoptProfile(userId: string, identity: SigningIdentity): Promise<void>;
  switchTenant(tenantId: string | undefined): Promise<void>;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({
  device,
  children,
}: {
  device: DeviceServices;
  children: ReactNode;
}) {
  const runtime = useRuntime();
  const [userId, setUserId] = useState(device.settings.get<string>('activeUser'));
  const [tenantId, setTenantId] = useState(device.settings.get<string>('activeTenant'));
  const [localIds, setLocalIds] = useState(() => device.keys.users());

  const identity = useRuntimeState((r) => identityOf(r.state));
  const myTenants = useRuntimeState((r) => (userId ? tenantsOf(r.state, userId) : []));

  const user = userId ? identity.users[userId] : undefined;
  const tenant = myTenants.find((t) => t.id === tenantId) ?? myTenants[0];
  const localProfiles = useMemo(
    () => localIds.map((id) => identity.users[id]).filter((u): u is UserProfile => !!u),
    [localIds, identity],
  );

  const switchProfile = useCallback(
    async (id: string | undefined) => {
      await device.settings.set('activeUser', id);
      await device.settings.set('activeTenant', undefined);
      setUserId(id);
      setTenantId(undefined);
    },
    [device],
  );

  const createProfile = useCallback(
    async (displayName: string, claim?: ProfileClaim) => {
      const id = claim?.userId ?? newId('user');
      const key = await generateSigningIdentity();
      await runtime.dispatch(
        registerUser(
          id,
          displayName,
          key.publicKey,
          claim && { tenant: claim.tenant, code: claim.code },
        ),
        { signer: key },
      );
      await device.keys.save(id, key);
      setLocalIds(device.keys.users());
      await switchProfile(id);
    },
    [device, runtime, switchProfile],
  );

  const adoptProfile = useCallback(
    async (id: string, key: SigningIdentity) => {
      await device.keys.save(id, key);
      setLocalIds(device.keys.users());
      await switchProfile(id);
    },
    [device, switchProfile],
  );

  const switchTenant = useCallback(
    async (id: string | undefined) => {
      await device.settings.set('activeTenant', id);
      setTenantId(id);
    },
    [device],
  );

  const value = useMemo<Session>(
    () => ({
      device,
      user,
      tenant,
      localProfiles,
      myTenants,
      createProfile,
      switchProfile,
      adoptProfile,
      switchTenant,
    }),
    [
      device,
      user,
      tenant,
      localProfiles,
      myTenants,
      createProfile,
      switchProfile,
      adoptProfile,
      switchTenant,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}

/** Session for screens that require a signed-in profile. */
export function useSignedIn() {
  const session = useSession();
  if (!session.user) throw new Error('No active profile');
  return { ...session, user: session.user };
}
