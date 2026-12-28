const FIREBASE_ERROR_MESSAGES = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.',
  'auth/user-not-found': 'No encontramos una cuenta registrada con ese correo electrónico.',
  'auth/wrong-password': 'La contraseña ingresada es incorrecta.',
  'auth/email-already-in-use': 'Ya existe una cuenta registrada con este correo electrónico.',
  'auth/weak-password': 'La contraseña es demasiado débil. Usa al menos 6 caracteres con letras y números.',
  'auth/invalid-email': 'El formato del correo electrónico no es válido.',
  'auth/too-many-requests': 'Demasiados intentos fallidos. Espera unos minutos antes de intentar de nuevo.',
  'auth/network-request-failed': 'Sin conexión con el servidor. Revisa tu internet e inténtalo nuevamente.',
  'auth/popup-closed-by-user': 'Se cerró la ventana de acceso con Google antes de completar el inicio de sesión.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo de nuevo.',
  'auth/requires-recent-login': 'Por seguridad, vuelve a confirmar tu contraseña actual antes de realizar esta acción.',
  'auth/operation-not-allowed': 'Este método de acceso no está habilitado en la configuración de Firebase.',
  'auth/user-disabled': 'Esta cuenta se encuentra deshabilitada. Contacta soporte.',
};

export function traducirErrorAuth(error, fallback = 'Ocurrió un error al autenticar. Inténtalo nuevamente.') {
  if (!error) return fallback;
  const code = error.code || '';
  if (code && FIREBASE_ERROR_MESSAGES[code]) {
    return FIREBASE_ERROR_MESSAGES[code];
  }
  if (typeof error.message === 'string' && error.message && !error.message.startsWith('Firebase:')) {
    return error.message;
  }
  return fallback;
}
