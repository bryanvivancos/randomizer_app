import { Input } from "@heroui/input"
import { useEffect, useRef, useState } from "react"
import { generateRandomNum } from "../logic/rand-number-generator/generateRandomNum"
import Button from "../components/ui/Button"
import Card from "../components/ui/Card"
import GamePage from "../components/ui/GamePage"
import Icon from "../components/ui/Icon"
import { inputClassNames } from "../components/ui/fieldStyles"

const RandNumGen = () => {
    const [minInputField, setMinInputField] = useState(0)
    const [maxInputField, setMaxInputField] = useState(0)
    const [result, setResult] = useState(null)
    const [showAlert, setShowAlert] = useState(false)
    const alertTimeout = useRef(null)

    useEffect(() => () => clearTimeout(alertTimeout.current), [])

    const handleGenerateNum = (min, max) => {
        const { result: newResult, showAlert: newShowAlert } = generateRandomNum({ min, max })

        setResult(newResult)
        setShowAlert(newShowAlert)

        clearTimeout(alertTimeout.current)
        if (newShowAlert) {
            alertTimeout.current = setTimeout(() => setShowAlert(false), 5000)
        }
    }

    const hasResult = result !== null && result !== undefined && !showAlert

    return (
        <GamePage title="Número aleatorio" description="Define un mínimo y un máximo para sacar un número al azar.">
            <Card className="flex flex-col gap-gutter-lg">
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                    <Input
                        isRequired
                        label="Número mínimo"
                        labelPlacement="outside"
                        placeholder="Número mínimo"
                        value={minInputField}
                        onValueChange={setMinInputField}
                        classNames={inputClassNames}
                    />
                    <Input
                        isRequired
                        label="Número máximo"
                        labelPlacement="outside"
                        placeholder="Número máximo"
                        value={maxInputField}
                        onValueChange={setMaxInputField}
                        classNames={inputClassNames}
                    />
                </div>

                <div className="flex min-h-40 flex-col items-center justify-center rounded-xl bg-surface-container-low p-6 text-center">
                    <p className="font-label text-label-sm text-on-surface-variant">Resultado</p>
                    <p aria-live="polite" className={`mt-2 w-full break-all font-mono tabular-nums text-on-surface ${String(result ?? "").length > 11 ? "text-headline-md md:text-display-lg-mobile" : "text-display-lg-mobile md:text-display-lg"}`}>
                        {hasResult ? (
                            <span key={result} className="inline-block animate-surface-enter">{result}</span>
                        ) : (
                            <span className="text-on-surface-variant">—</span>
                        )}
                    </p>
                    {!hasResult && !showAlert && (
                        <p className="mt-2 font-body text-body-md text-on-surface-variant">Pulsa Generar para sacar un número.</p>
                    )}
                </div>

                {showAlert && (
                    <div role="alert" className="flex animate-fade-in items-start gap-3 rounded-xl bg-error-container p-4 text-on-error-container">
                        <Icon name="error" className="text-title-lg" />
                        <p className="font-body text-body-md">
                            Debe ingresar números en la parte superior y el número mínimo debe ser menor al máximo.
                        </p>
                    </div>
                )}

                <Button icon="casino" className="w-full sm:w-auto sm:self-end" onClick={() => handleGenerateNum(minInputField, maxInputField)}>
                    Generar
                </Button>
            </Card>
        </GamePage>
    )
}

export default RandNumGen
