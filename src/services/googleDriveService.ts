import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_FOLDER_ID = '1Wsl2vikl4GIuiGs_FUgNBxIK1FiAnfgL';
export const DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1Wsl2vikl4GIuiGs_FUgNBxIK1FiAnfgL?usp=sharing';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';

// Strictly held in JS memory only — NEVER written to localStorage or sessionStorage.
let inMemoryAccessToken: string | null = null;
let firebaseAuthInstance: Auth | null = null;

function ensureFirebaseAuth(): Auth {
  if (firebaseAuthInstance) return firebaseAuthInstance;
  const app: FirebaseApp =
    getApps().length > 0
      ? getApp()
      : initializeApp({
          apiKey: firebaseConfig.apiKey,
          authDomain: firebaseConfig.authDomain,
          projectId: firebaseConfig.projectId,
          storageBucket: firebaseConfig.storageBucket,
          messagingSenderId: firebaseConfig.messagingSenderId,
          appId: firebaseConfig.appId,
        });
  const auth = getAuth(app);
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      inMemoryAccessToken = null;
    }
  });
  firebaseAuthInstance = auth;
  return auth;
}

export function subscribeAuthUser(listener: (user: User | null) => void): () => void {
  try {
    const auth = ensureFirebaseAuth();
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        inMemoryAccessToken = null;
      }
      listener(user);
    });
  } catch {
    listener(null);
    return () => {};
  }
}

export function getActiveDriveAccessToken(): string | null {
  return inMemoryAccessToken;
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  hasDriveToken: boolean;
}> {
  const auth = ensureFirebaseAuth();
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_SCOPE);
  provider.setCustomParameters({
    prompt: 'select_account',
  });

  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken ?? null;
    inMemoryAccessToken = token;
    if (!token) {
      throw new Error(
        'Google completó el inicio de sesión pero no otorgó token de acceso a Drive. Intenta nuevamente aceptando los permisos de Google Drive.',
      );
    }
    return {
      user: result.user,
      hasDriveToken: true,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Se cerró la ventana de inicio de sesión antes de completar la autorización.');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e intenta de nuevo.',
      );
    }
    throw new Error(
      err instanceof Error
        ? err.message
        : 'No se pudo iniciar sesión con Google para conectar Google Drive.',
    );
  }
}

export async function signOutGoogleDrive(): Promise<void> {
  inMemoryAccessToken = null;
  try {
    const auth = ensureFirebaseAuth();
    await signOut(auth);
  } catch {
    // Token is already cleared in memory
  }
}

export interface DriveExistingFile {
  id: string;
  name: string;
  webViewLink?: string;
  modifiedTime?: string;
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function mapDriveHttpError(status: number, fallbackMessage: string): Error {
  if (status === 401) {
    inMemoryAccessToken = null;
    return new Error(
      'Tu sesión de acceso a Google Drive expiró. Pulsa "Conectar Google Drive" para autorizar nuevamente.',
    );
  }
  if (status === 403) {
    return new Error(
      'Tu cuenta de Google no tiene permisos suficientes en la carpeta compartida de Drive (o rechazó el permiso de Drive).',
    );
  }
  if (status === 404) {
    return new Error(
      'No se encontró la carpeta de destino en Google Drive o no tienes acceso a ella.',
    );
  }
  return new Error(fallbackMessage);
}

export async function checkExistingFileInDrive(
  fileName: string,
): Promise<DriveExistingFile | null> {
  const token = inMemoryAccessToken;
  if (!token) {
    throw new Error('Inicia sesión con Google Drive antes de guardar los archivos.');
  }

  const q = `'${DRIVE_FOLDER_ID}' in parents and name = '${escapeDriveQueryValue(fileName)}' and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent('files(id,name,webViewLink,modifiedTime)')}&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    let detail = `Error ${response.status} al consultar la carpeta de Google Drive.`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) detail = errJson.error.message;
    } catch {
      // keep default detail
    }
    throw mapDriveHttpError(response.status, detail);
  }

  const data = (await response.json()) as { files?: DriveExistingFile[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export interface UploadDriveFileParams {
  fileName: string;
  mimeType: string;
  contentBlob: Blob;
  overwriteFileId?: string;
}

export interface UploadedDriveFile {
  id: string;
  name: string;
  webViewLink: string;
  overwritten: boolean;
}

export async function uploadFileToDrive(
  params: UploadDriveFileParams,
): Promise<UploadedDriveFile> {
  const token = inMemoryAccessToken;
  if (!token) {
    throw new Error('Inicia sesión con Google Drive antes de subir archivos.');
  }

  const isOverwrite = Boolean(params.overwriteFileId);
  const metadata = isOverwrite
    ? { name: params.fileName, mimeType: params.mimeType }
    : { name: params.fileName, mimeType: params.mimeType, parents: [DRIVE_FOLDER_ID] };

  const boundary = `shrek_drive_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  const delimiter = `--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadataPart =
    `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `${delimiter}Content-Type: ${params.mimeType}\r\n\r\n`;

  const bodyBlob = new Blob([metadataPart, params.contentBlob, closeDelimiter], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const endpoint = isOverwrite
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(params.overwriteFileId!)}?uploadType=multipart&supportsAllDrives=true&fields=${encodeURIComponent('id,name,webViewLink')}`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=${encodeURIComponent('id,name,webViewLink')}`;

  const response = await fetch(endpoint, {
    method: isOverwrite ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: bodyBlob,
  });

  if (!response.ok) {
    let detail = `Error ${response.status} al guardar "${params.fileName}" en Google Drive.`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) detail = errJson.error.message;
    } catch {
      // keep default detail
    }
    throw mapDriveHttpError(response.status, detail);
  }

  const uploaded = (await response.json()) as {
    id: string;
    name: string;
    webViewLink?: string;
  };

  return {
    id: uploaded.id,
    name: uploaded.name || params.fileName,
    webViewLink:
      uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
    overwritten: isOverwrite,
  };
}
