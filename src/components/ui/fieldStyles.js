// Tailwind class slots for HeroUI form components, built on the semantic tokens.
// HeroUI keeps behaviour/accessibility; all visuals come from our tokens (both themes).
// HeroUI's own variant classes are not generated here, so invalid state is read from
// the `data-invalid` attribute on the base slot (a `group`).
const box = "w-full rounded-[12px] border border-outline bg-surface-container-low px-3 transition-colors duration-state-change hover:border-on-surface-variant focus-within:border-primary group-data-[invalid=true]:border-error"

// Neutralizes HeroUI's wrapper so the label sits above our bordered box.
const plainWrapper = "flex !h-auto !min-h-0 flex-col items-stretch gap-1 !bg-transparent !p-0 !shadow-none"

export const inputClassNames = {
    base: "group w-full",
    label: "!static !translate-y-0 !pointer-events-auto font-label text-label-lg !text-on-surface-variant",
    mainWrapper: "w-full",
    inputWrapper: plainWrapper,
    innerWrapper: `${box} flex !h-12 items-center gap-2`,
    input: "w-full bg-transparent font-body text-body-lg !text-on-surface placeholder:text-on-surface-variant outline-none",
    // HeroUI ships this slot as `hidden` and relies on variants Tailwind does not generate here.
    helperWrapper: "flex flex-col px-1 pt-1",
    description: "font-label text-label-sm !text-on-surface-variant",
    errorMessage: "font-label text-label-sm !text-error",
}

export const textareaClassNames = {
    ...inputClassNames,
    label: `${inputClassNames.label} mb-1 block`,
    inputWrapper: `${box} py-3`,
    innerWrapper: "flex w-full items-start",
    input: `${inputClassNames.input} min-h-24`,
}

export const dateInputClassNames = {
    base: "group flex w-full flex-col gap-1",
    label: "font-label text-label-lg !text-on-surface-variant",
    inputWrapper: "flex w-full flex-col !items-stretch !gap-0 !p-0",
    innerWrapper: `${box} flex !h-12 !items-center gap-2`,
    input: "flex items-center font-body text-body-lg",
    segment: "rounded-sm !text-on-surface data-[placeholder=true]:!text-on-surface-variant focus:bg-primary-container focus:!text-on-primary-container data-[placeholder=true]:focus:!text-on-primary-container outline-none",
    helperWrapper: `!static ${inputClassNames.helperWrapper}`,
    errorMessage: inputClassNames.errorMessage,
}
