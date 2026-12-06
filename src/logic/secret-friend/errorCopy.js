const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export const formatWait = (seconds) => {
    if (seconds < 60) return plural(Math.ceil(seconds), 'segundo')
    if (seconds < 3600) return plural(Math.ceil(seconds / 60), 'minuto')
    return plural(Math.ceil(seconds / 3600), 'hora')
}

const retryText = (seconds) => (seconds > 0 ? `Vuelve a intentarlo en ${formatWait(seconds)}.` : 'Vuelve a intentarlo más tarde.')

const remainingText = (remaining) => {
    if (!Number.isInteger(remaining)) return ''
    if (remaining <= 0) return ' No te quedan intentos por ahora.'
    return remaining === 1 ? ' Te queda 1 intento.' : ` Te quedan ${remaining} intentos.`
}

const messages = {
    invalid_input: () => 'Revisa los datos ingresados.',
    wrong_password: ({ remainingAttempts }) => `Contraseña incorrecta.${remainingText(remainingAttempts)}`,
    invalid_link: () => 'Este enlace no es válido o ya venció. Los datos se eliminan 30 días después de la fecha del intercambio.',
    expired: () => 'Este intercambio venció: solo estuvo disponible hasta 30 días después de su fecha.',
    request_conflict: () => 'La solicitud chocó con un intento anterior. Vuelve a confirmar para intentarlo de nuevo.',
    payload_too_large: () => 'La información enviada es demasiado grande. Usa un logo más ligero o quítalo.',
    too_many_attempts: ({ retryAfterSeconds }) => `Demasiados intentos fallidos. ${retryText(retryAfterSeconds)}`,
    rate_limited: ({ retryAfterSeconds }) => `Hay demasiadas solicitudes desde tu conexión. ${retryText(retryAfterSeconds)}`,
    server_error: () => 'Algo salió mal de nuestro lado. Vuelve a intentarlo.',
    network_error: () => 'No pudimos conectar. Revisa tu conexión a internet y vuelve a intentarlo.',
    not_configured: () => 'Amigo secreto todavía no está configurado en esta versión de la aplicación.',
}

export const errorMessage = (error) => {
    const build = Object.hasOwn(messages, error?.code ?? '') ? messages[error.code] : messages.server_error
    return build(error ?? {})
}

export const isDeadLink = (error) => error?.code === 'invalid_link' || error?.code === 'expired'
