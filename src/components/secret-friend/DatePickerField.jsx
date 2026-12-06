import { useRef } from "react"
import { DateInput } from "@heroui/date-input"
import { parseDate } from "@internationalized/date"
import Icon from "../ui/Icon"

// Date field that can be typed (segments) or picked from the browser's calendar, which is
// touch friendly and follows the system language and color scheme. The native input is only
// a hidden picker; the segments stay the single source of the value.
const DatePickerField = ({ value, onChange, min, ...props }) => {
    const pickerRef = useRef(null)

    const openPicker = () => {
        const picker = pickerRef.current
        if (typeof picker.showPicker === "function") picker.showPicker()
        else picker.focus()
    }

    return (
        <div className="relative">
            <DateInput
                {...props}
                value={value}
                onChange={onChange}
                endContent={
                    <button
                        type="button"
                        aria-label="Elegir fecha en el calendario"
                        onClick={openPicker}
                        className="-mr-2 inline-flex size-10 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-primary"
                    >
                        <Icon name="calendar_today" className="text-title-lg" />
                    </button>
                }
            />
            <input
                ref={pickerRef}
                type="date"
                tabIndex={-1}
                aria-hidden="true"
                min={min}
                value={value?.toString() ?? ""}
                onChange={(e) => onChange(e.target.value ? parseDate(e.target.value) : null)}
                className="pointer-events-none absolute right-0 bottom-0 size-px opacity-0"
            />
        </div>
    )
}

export default DatePickerField
