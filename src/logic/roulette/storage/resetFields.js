
//Function for reset fields from storage
export const resetFields = ({ item, resetFns = {} }) => {
    const { setFields, setText } = resetFns

    switch (item) {
        //elimina los inputs de roulette
        case "input":
            if (setFields) {
                setFields([{ value: "" }])
                window.localStorage.removeItem("inputFields")
            }
            break
        //elimina el textarea de roulette
        case "textarea":
            if (setText) {
                setText("")
                window.localStorage.removeItem("textValue")
            }
            break
        default:
            console.warn(`resetFields: Tipo de item desconocido ${item}`)
    }
}
