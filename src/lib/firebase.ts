import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity validation (per Firebase integration guidelines)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGooglePopup(): Promise<string> {
  const credential = await signInWithPopup(auth, googleProvider);
  const idToken = await credential.user.getIdToken();

  // Sync verified user preferences to Firestore respecting Eight Pillars schema
  if (credential.user.emailVerified) {
    const uid = credential.user.uid;
    const publicPath = `users/${uid}`;
    const privatePath = `users/${uid}/private/profile`;
    try {
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          displayName: (credential.user.displayName || 'SmartQueue User').slice(0, 120),
          role: 'customer',
          language: 'en',
          easyAccessMode: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      // Ignore if profile already exists with elevated role or restricted update keys
      try {
        await updateDoc(doc(db, 'users', uid), {
          displayName: (credential.user.displayName || 'SmartQueue User').slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      } catch {
        console.warn('Firestore profile sync skipped:', publicPath, err);
      }
    }

    try {
      await setDoc(
        doc(db, 'users', uid, 'private', 'profile'),
        {
          uid,
          email: (credential.user.email || '').slice(0, 254),
          phone: '',
          isSeniorCitizen: false,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore private profile sync note:', privatePath, err);
    }
  }

  return idToken;
}

export async function syncBookingToFirestore(booking: {
  id: string;
  tokenNumber: string;
  organisationId: string;
  organisationName: string;
  branchId: string;
  branchName: string;
  serviceId: string;
  serviceName: string;
  beneficiaryName: string;
  isSeniorPriority: boolean;
  bookingDate: string;
  timeSlot: string;
  status: string;
}) {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) return;
  const path = `bookings/${booking.id}`;
  try {
    await setDoc(doc(db, 'bookings', booking.id), {
      userId: currentUser.uid,
      tokenNumber: booking.tokenNumber.slice(0, 32),
      organisationId: booking.organisationId.slice(0, 128),
      organisationName: booking.organisationName.slice(0, 160),
      branchId: booking.branchId.slice(0, 128),
      branchName: booking.branchName.slice(0, 160),
      serviceId: booking.serviceId.slice(0, 128),
      serviceName: booking.serviceName.slice(0, 160),
      beneficiaryName: booking.beneficiaryName.slice(0, 120),
      isSeniorPriority: Boolean(booking.isSeniorPriority),
      bookingDate: booking.bookingDate.slice(0, 20),
      timeSlot: booking.timeSlot.slice(0, 40),
      status: booking.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function signOutFirebase() {
  try {
    await fbSignOut(auth);
  } catch {
    // Ignore if not signed into Firebase
  }
}
