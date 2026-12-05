import { Outlet } from "react-router-dom"
import Header from "./Header"
import Footer from "./Footer"

const Layout = () => (
    <div className="flex min-h-dvh flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-gutter-md md:px-page-margin">
            <Outlet />
        </main>
        <Footer />
    </div>
)

export default Layout
