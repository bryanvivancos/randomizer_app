// Validation and normalization shared by the browser and the Edge Functions,
// so both sides apply exactly the same rules. No dependencies, no runtime APIs.

export const LIMITS = Object.freeze({
    participantsMin: 3,
    participantsMax: 100,
    exchangeNameMax: 80,
    personNameMax: 60,
    groupNameMax: 80,
    messageMax: 500,
    passwordMin: 6,
    passwordMax: 128,
    budgetMax: 1_000_000_000,
    eventYearsAhead: 2,
    logoInputMaxBytes: 2 * 1024 * 1024,
    logoStoredMaxBytes: 512 * 1024,
    logoMaxDimension: 512,
    retentionDays: 30,
})

export const CURRENCIES = Object.freeze(['PEN', 'USD', 'EUR', 'ARS', 'BOB', 'BRL', 'CLP', 'COP', 'MXN', 'UYU'])

export const LOGO_TYPES = Object.freeze(['image/png', 'image/jpeg', 'image/webp'])

const asString = (value) => (typeof value === 'string' ? value : '')

// Control characters (except tab and line breaks) and lone surrogates cannot be stored by Postgres.
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose
const UNSTORABLE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g

const clean = (value) => asString(value).replace(UNSTORABLE, '').normalize('NFC')

export const normalizeText = (value) => clean(value).replace(/\s+/g, ' ').trim()

const normalizeMultiline = (value) => clean(value).replace(/\r\n?/g, '\n').trim()

export const parseParticipantList = (raw) => asString(raw).split(/\r\n?|\n/).map(normalizeText).filter(Boolean)

// Participants are identified by id; labels only help people tell equal names apart.
export const labelParticipants = (names) => {
    const keyOf = (name) => name.toLocaleLowerCase('es')
    const totals = new Map()
    for (const name of names) totals.set(keyOf(name), (totals.get(keyOf(name)) ?? 0) + 1)

    const used = new Set(names.filter((name) => totals.get(keyOf(name)) === 1).map(keyOf))
    const counters = new Map()

    return names.map((name) => {
        const key = keyOf(name)
        if (totals.get(key) === 1) return name

        let number = counters.get(key) ?? 0
        let label
        do {
            number += 1
            label = `${name} (${number})`
        } while (used.has(keyOf(label)))

        counters.set(key, number)
        used.add(keyOf(label))
        return label
    })
}

const isRealDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const checkRequiredText = (errors, field, value, max) => {
    if (!value) errors[field] = 'Este campo es obligatorio'
    else if (value.length > max) errors[field] = `Usa como máximo ${max} caracteres`
}

const checkParticipants = (errors, names) => {
    if (names.length < LIMITS.participantsMin) {
        errors.participants = `Ingresa de ${LIMITS.participantsMin} a ${LIMITS.participantsMax} participantes`
    } else if (names.length > LIMITS.participantsMax) {
        errors.participants = `El máximo es de ${LIMITS.participantsMax} participantes`
    } else if (names.some((name) => name.length > LIMITS.personNameMax)) {
        errors.participants = `Cada nombre admite como máximo ${LIMITS.personNameMax} caracteres`
    }
}

const checkEventDate = (errors, eventDate, today) => {
    if (!eventDate) errors.eventDate = 'Este campo es obligatorio'
    else if (!isRealDate(eventDate)) errors.eventDate = 'Ingresa una fecha válida'
    else if (eventDate < today) errors.eventDate = 'La fecha no puede estar en el pasado'
    else if (eventDate > `${Number(today.slice(0, 4)) + LIMITS.eventYearsAhead}${today.slice(4)}`) {
        errors.eventDate = `La fecha no puede superar los ${LIMITS.eventYearsAhead} años`
    }
}

const checkBudget = (errors, budget) => {
    if (typeof budget !== 'number' || !Number.isFinite(budget) || budget < 0.01) {
        errors.budget = 'Ingresa un presupuesto de al menos 0,01'
    } else if (budget > LIMITS.budgetMax) {
        errors.budget = 'El presupuesto es demasiado alto'
    } else if (Math.abs(Math.round(budget * 100) - budget * 100) > 1e-6) {
        errors.budget = 'Usa como máximo 2 decimales'
    }
}

// `today` is an ISO date (YYYY-MM-DD) chosen by the caller.
export const validateExchange = (input, { today }) => {
    const source = input && typeof input === 'object' ? input : {}
    const listed = Array.isArray(source.participants) ? source.participants.map(normalizeText).filter(Boolean) : []
    const organizerName = normalizeText(source.organizerName)
    const includeOrganizer = source.includeOrganizer === true

    const value = {
        name: normalizeText(source.name),
        organizerName,
        eventDate: asString(source.eventDate),
        budget: source.budget,
        currency: asString(source.currency),
        participants: includeOrganizer && organizerName ? [organizerName, ...listed] : listed,
        includeOrganizer,
        groupName: normalizeText(source.groupName),
        message: normalizeMultiline(source.message),
        password: asString(source.password).normalize('NFC'),
    }

    const errors = {}
    checkRequiredText(errors, 'name', value.name, LIMITS.exchangeNameMax)
    checkRequiredText(errors, 'organizerName', value.organizerName, LIMITS.personNameMax)
    checkEventDate(errors, value.eventDate, today)
    checkBudget(errors, value.budget)
    if (!CURRENCIES.includes(value.currency)) errors.currency = 'Elige una moneda'
    checkParticipants(errors, value.participants)
    if (value.groupName.length > LIMITS.groupNameMax) errors.groupName = `Usa como máximo ${LIMITS.groupNameMax} caracteres`
    if (value.message.length > LIMITS.messageMax) errors.message = `Usa como máximo ${LIMITS.messageMax} caracteres`

    if (!value.password.trim()) errors.password = 'Este campo es obligatorio'
    else if (value.password.length < LIMITS.passwordMin) errors.password = `Usa al menos ${LIMITS.passwordMin} caracteres`
    else if (value.password.length > LIMITS.passwordMax) errors.password = `Usa como máximo ${LIMITS.passwordMax} caracteres`

    return { value, errors }
}

// Returns an error message, or an empty string when the file is acceptable.
export const validateLogoMeta = ({ type, size }, maxBytes) => {
    if (!LOGO_TYPES.includes(type)) return 'Usa una imagen PNG, JPG o WebP'
    if (!(size > 0) || size > maxBytes) return `La imagen no puede superar ${Math.round(maxBytes / 1024)} KB`
    return ''
}
