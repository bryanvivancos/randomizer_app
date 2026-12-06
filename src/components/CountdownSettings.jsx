import { Input } from "@heroui/input"
import Chip from "./ui/Chip"
import { inputClassNames } from "./ui/fieldStyles"
import { QUICK_DURATIONS } from "../logic/roulette/countdown"

const OPTIONS = [
    ...QUICK_DURATIONS.map((value) => ({ value, label: `${value} segundos` })),
    { value: "custom", label: "Personalizado" },
]

const CountdownSettings = ({ preference, onChange, isInvalid, inputRef, onSubmit }) => (
    <div className="flex flex-col gap-gutter-sm">
        <span id="countdown-label" className="font-label text-label-lg text-on-surface-variant">Cuenta regresiva</span>
        <div role="group" aria-labelledby="countdown-label" className="flex flex-wrap gap-gutter-sm">
            {OPTIONS.map((option) => (
                <Chip
                    key={option.value}
                    className="min-h-11"
                    active={preference.mode === option.value}
                    onClick={() => onChange({ ...preference, mode: option.value })}
                >
                    {option.label}
                </Chip>
            ))}
        </div>

        {preference.mode === "custom" && (
            <Input
                ref={inputRef}
                aria-label="Duración en segundos"
                placeholder="Duración en segundos"
                inputMode="numeric"
                value={preference.custom}
                onValueChange={(custom) => onChange({ ...preference, custom })}
                onKeyDown={(e) => {
                    if (e.key !== "Enter") return
                    e.preventDefault()
                    if (!e.repeat) onSubmit()
                }}
                isInvalid={isInvalid}
                errorMessage="Ingresa un número entero de segundos mayor que 0."
                variant="flat"
                classNames={{ ...inputClassNames, input: `${inputClassNames.input} font-mono` }}
            />
        )}
    </div>
)

export default CountdownSettings
