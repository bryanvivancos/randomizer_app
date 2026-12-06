const dateFormat = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// Calendar dates are formatted in UTC so the day never shifts with the time zone.
export const formatEventDate = (isoDate) => {
    const date = new Date(`${isoDate}T00:00:00Z`)
    return Number.isNaN(date.getTime()) ? String(isoDate) : dateFormat.format(date)
}

export const formatBudget = (amount, currency) => {
    try {
        return new Intl.NumberFormat('es', { style: 'currency', currency, currencyDisplay: 'code' }).format(amount)
    } catch {
        return `${amount} ${currency}`.trim()
    }
}
